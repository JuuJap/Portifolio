'use strict';
// Lanyard: presença pública, sem token, com WebSocket e fallback REST.
(() => {
  const config = window.CRIMSON;
  const id = config.discordId;
  if (!/^\d{17,20}$/.test(id)) return;
  const $ = name => document.getElementById(name);
  const card = $('discord-card'), avatar = $('discord-avatar');
  const status = $('discord-status'), dot = $('discord-dot');
  const custom = $('discord-custom'), activities = $('discord-activities');
  const placeholder = 'assets/images/discord-placeholder.svg';
  const labels = {online:'Online',idle:'Ausente',dnd:'Não perturbe',offline:'Offline'};
  const types = {0:'Jogando',1:'Transmitindo',2:'Ouvindo',3:'Assistindo',5:'Competindo'};
  let ws, heartbeat, watchdog, retry, poll, clock, attempts = 0, lastSocketUpdate = 0, lastData = 0, stopped = false, fetching = false, freshTimer;
  card.href = `https://discord.com/users/${id}`;
  $('discord-name').textContent = config.discordFallbackName;
  $('discord-user').textContent = '@' + config.discordFallbackUsername;
  avatar.addEventListener('error', () => { if (!avatar.src.endsWith(placeholder)) avatar.src = placeholder; });
  function image(el, url) { if (el.getAttribute('src') !== url) el.src = url; }
  function text(value, max = 180) { return typeof value === 'string' ? value.trim().slice(0,max) : ''; }
  function safeHttps(value) { try { const u = new URL(value); return u.protocol === 'https:' ? u.href : ''; } catch { return ''; } }
  function elapsed(start) {
    if (!Number.isFinite(start) || start <= 0 || start > Date.now()) return '';
    const s = Math.floor((Date.now()-start)/1000), h = Math.floor(s/3600), m = Math.floor(s%3600/60);
    return h ? `Há ${h}h ${m}min` : m ? `Há ${m}min` : 'Agora mesmo';
  }
  function tick(){ for(const el of activities.querySelectorAll('[data-start]')) el.textContent = elapsed(Number(el.dataset.start)); }
  function activityImage(a){
    const asset = a.assets?.large_image;
    if (typeof asset !== 'string') return '';
    if (/^\d+$/.test(a.application_id) && /^\d+$/.test(asset)) return `https://cdn.discordapp.com/app-assets/${a.application_id}/${asset}.png?size=128`;
    if(asset.startsWith('mp:external/')) return `https://media.discordapp.net/${asset.slice(3)}`;
    return '';
  }
  function addActivity(label, title, detail, start, artwork, fallback){
    if(!title) return;
    const row = document.createElement('div'); row.className='discord-activity';
    const icon = document.createElement('span'); icon.className='discord-activity-art'; icon.textContent=fallback; icon.setAttribute('aria-hidden','true');
    if(artwork){const img = document.createElement('img'); img.className='discord-activity-art';img.alt='';img.referrerPolicy='no-referrer';img.addEventListener('error',()=>img.replaceWith(icon),{once:true});img.src=artwork;row.append(img);}else row.append(icon);
    const copy = document.createElement('div');copy.className='discord-activity-copy';
    const heading=document.createElement('span');heading.textContent=label;
    const name=document.createElement('strong');name.textContent=title;copy.append(heading,name);
    if(detail){const line=document.createElement('span');line.textContent=detail;copy.append(line);}
    if(elapsed(start)){const time=document.createElement('span');time.dataset.start=String(start);time.textContent=elapsed(start);copy.append(time);}
    row.append(copy);activities.append(row);
  }
  function unavailable(message='Presença indisponível') {
    status.textContent=message;dot.dataset.status='unknown';custom.hidden=true;activities.hidden=true;
  }
  function render(data){
    if(!data || data.discord_user?.id!==id) return false;
    const user=data.discord_user, hash=text(user.avatar,100);
    const name=text(user.global_name)||text(user.display_name)||text(user.username)||config.discordFallbackName;
    $('discord-name').textContent=name; $('discord-user').textContent='@'+(text(user.username)||config.discordFallbackUsername);
    card.setAttribute('aria-label',`Abrir perfil de ${name} no Discord`);
    const url=/^(a_)?[a-f0-9]{32}$/i.test(hash)?`https://cdn.discordapp.com/avatars/${id}/${hash}.${hash.startsWith('a_')?'gif':'png'}?size=128`:placeholder;
    image(avatar,url);
    const state=Object.hasOwn(labels,data.discord_status)?data.discord_status:'unknown';
    dot.dataset.status=state;status.textContent=labels[state]||'Status indisponível';
    const list=Array.isArray(data.activities)?data.activities:[];
    const customStatus=list.find(a=>a?.type===4);
    custom.textContent=state==='offline'?'': [text(customStatus?.emoji?.name,32),text(customStatus?.state)].filter(Boolean).join(' ');
    custom.hidden=!custom.textContent;
    activities.replaceChildren();
    if(state!=='offline'){
      const spotify=data.listening_to_spotify&&data.spotify;
      if(spotify) addActivity('Ouvindo no Spotify',text(spotify.song),text(spotify.artist),null,safeHttps(spotify.album_art_url),'♫');
      for(const a of list){
        if(activities.children.length>=2) break;
        if(!a||!Object.hasOwn(types,a.type)||(spotify&&a.name==='Spotify'))continue;
        addActivity(types[a.type],text(a.name),text(a.details)||text(a.state),a.timestamps?.start,activityImage(a),a.type===0?'◈':'♪');
      }
    }
    activities.hidden=!activities.children.length;lastData=Date.now();clearTimeout(freshTimer);
    freshTimer=setTimeout(()=>unavailable('Presença temporariamente indisponível'),150000);
    return true;
  }
  async function refresh(){
    if(stopped||fetching||document.hidden)return;
    fetching=true;const start=Date.now();const controller=new AbortController();const timeout=setTimeout(()=>controller.abort(),8000);
    try{
      const response=await fetch(`https://api.lanyard.rest/v1/users/${id}`,{signal:controller.signal,cache:'no-store'});
      const result=await response.json();
      if(lastSocketUpdate>start||stopped)return;
      if(!response.ok||!result.success||!render(result.data))throw Error('presence');
    }catch{if(!lastData||Date.now()-lastData>150000)unavailable('Presença indisponível');}
    finally{clearTimeout(timeout);fetching=false;}
  }
  function connect(){
    if(stopped||ws&&[0,1].includes(ws.readyState))return;
    clearTimeout(retry);
    let socket;
    try{socket=new WebSocket('wss://api.lanyard.rest/socket');}catch{schedule();return;}
    ws=socket;
    watchdog=setTimeout(()=>socket.close(),12000);
    socket.onmessage=event=>{
      if(ws!==socket||stopped)return;
      let packet;try{packet=JSON.parse(event.data);}catch{return;}
      if(packet.op===1){
        const interval=Number(packet.d?.heartbeat_interval);
        if(!Number.isFinite(interval)||interval<1000){socket.close();return;}
        socket.send(JSON.stringify({op:2,d:{subscribe_to_id:id}}));
        clearInterval(heartbeat);heartbeat=setInterval(()=>{if(socket.readyState===1)socket.send(JSON.stringify({op:3}));},interval);
      }else if(packet.op===0&&['INIT_STATE','PRESENCE_UPDATE'].includes(packet.t)&&render(packet.d)){
        lastSocketUpdate=Date.now();attempts=0;clearTimeout(watchdog);
      }
    };
    socket.onerror=()=>socket.close();
    socket.onclose=()=>{if(ws!==socket)return;clearInterval(heartbeat);clearTimeout(watchdog);ws=null;if(!stopped){refresh();schedule();}};
  }
  function schedule(){if(stopped)return;clearTimeout(retry);const delay=Math.min(60000,2000*2**Math.min(attempts++,5));retry=setTimeout(connect,delay);}
  function start(){stopped=false;refresh();connect();poll=setInterval(refresh,60000);clock=setInterval(tick,15000);}
  function stop(){stopped=true;clearTimeout(retry);clearTimeout(watchdog);clearTimeout(freshTimer);clearInterval(heartbeat);clearInterval(poll);clearInterval(clock);if(ws){const socket=ws;ws=null;socket.close();}}
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!stopped){refresh();connect();tick();}});
  window.addEventListener('pagehide',stop);window.addEventListener('pageshow',e=>{if(e.persisted&&stopped)start();});
  start();
})();
