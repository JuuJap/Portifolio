'use strict';
const config = window.CRIMSON;
const $ = id => document.getElementById(id);
const video = $('city'), audio = $('music');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
let motionPaused = reduceMotion.matches;
let loading = false;
const playButton = $('play'), volume = $('volume'), motion = $('motion');
const icons = {
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.14v13.72a1 1 0 0 0 1.53.85l10.2-6.86a1 1 0 0 0 0-1.66L9.53 4.3A1 1 0 0 0 8 5.14Z"/></svg>',
  pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5.75A.75.75 0 0 1 7.75 5h2.5a.75.75 0 0 1 .75.75v12.5a.75.75 0 0 1-.75.75h-2.5a.75.75 0 0 1-.75-.75V5.75Zm6 0A.75.75 0 0 1 13.75 5h2.5a.75.75 0 0 1 .75.75v12.5a.75.75 0 0 1-.75.75h-2.5a.75.75 0 0 1-.75-.75V5.75Z"/></svg>',
  videoOn: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.75 6A2.75 2.75 0 0 0 2 8.75v6.5A2.75 2.75 0 0 0 4.75 18h8.5A2.75 2.75 0 0 0 16 15.25V14.4l4.28 2.45a1.15 1.15 0 0 0 1.72-1V8.15a1.15 1.15 0 0 0-1.72-1L16 9.6v-.85A2.75 2.75 0 0 0 13.25 6h-8.5Z"/></svg>',
  videoOff: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.75 6A2.75 2.75 0 0 0 2 8.75v6.5A2.75 2.75 0 0 0 4.75 18h8.5A2.75 2.75 0 0 0 16 15.25V14.4l4.28 2.45a1.15 1.15 0 0 0 1.72-1V8.15a1.15 1.15 0 0 0-1.72-1L16 9.6v-.85A2.75 2.75 0 0 0 13.25 6h-8.5Z"/><path d="M4 4.72 19.28 20l-1.06 1.06L2.94 5.78 4 4.72Z"/></svg>'
};

function updateAudio(){
  const playing = !audio.paused;
  $('play-icon').innerHTML = playing ? icons.pause : icons.play;
  playButton.setAttribute('aria-label',playing?'Pausar música':'Reproduzir música');
  playButton.setAttribute('aria-pressed',String(playing));
  $('audio-state').textContent = playing?'LO-FI / TOCANDO':'LO-FI / PAUSADO';
}
async function playAudio(){try{await audio.play();}catch{ $('audio-state').textContent='ÁUDIO INDISPONÍVEL'; }}
function applyMotion(){
  const pause = motionPaused || document.hidden;
  if(pause){video.pause();video.style.visibility='hidden';}else{video.style.visibility='visible';video.play().catch(()=>{video.style.visibility='hidden';});}
  $('motion-icon').innerHTML = pause ? icons.videoOff : icons.videoOn;
  motion.setAttribute('aria-pressed',String(motionPaused));
  motion.setAttribute('aria-label',motionPaused?'Retomar fundo animado':'Pausar fundo animado');
}
volume.value=config.initialVolume;audio.volume=Number(volume.value)/100;
volume.addEventListener('input',()=>{audio.volume=Number(volume.value)/100;});
playButton.addEventListener('click',()=>{if(audio.paused)playAudio();else audio.pause();});
for(const event of ['play','pause','ended'])audio.addEventListener(event,updateAudio);
audio.addEventListener('error',()=>{$('audio-state').textContent='ÁUDIO INDISPONÍVEL';});
motion.addEventListener('click',()=>{motionPaused=!motionPaused;applyMotion();});
reduceMotion.addEventListener('change',e=>{motionPaused=e.matches;applyMotion();});
document.addEventListener('visibilitychange',applyMotion);
applyMotion();
updateAudio();
if(config.bio.trim())$('bio').textContent=config.bio;
for(const link of config.socials){try{const url=new URL(link.url);if(!['https:','mailto:'].includes(url.protocol))continue;const a=document.createElement('a');a.href=url.href;a.textContent=link.label;a.target='_blank';a.rel='noopener noreferrer';$('socials').append(a);}catch{}}
$('socials').hidden=!$('socials').children.length;
$('year').textContent=new Date().getFullYear();
function createRepo(repo){
  const card=document.createElement('a');card.className='repo-card';
  card.href=`https://github.com/${encodeURIComponent(config.github)}/${encodeURIComponent(repo.name)}`;card.target='_blank';card.rel='noopener noreferrer';
  const title=document.createElement('h4');title.textContent=repo.name+' ↗';
  const desc=document.createElement('p');desc.textContent=repo.description||'Repositório público no GitHub.';
  const meta=document.createElement('div');meta.className='repo-meta';
  const language=document.createElement('span');language.textContent=repo.language||'Código';
  const stars=document.createElement('span');stars.textContent=`★ ${Number(repo.stargazers_count)||0}`;
  meta.append(language,stars);card.append(title,desc,meta);return card;
}
async function loadRepos(){
  if(loading)return;loading=true;$('load-repos').disabled=true;$('repos-status').textContent='Consultando o GitHub…';
  const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),9000);
  try{
    const url=`https://api.github.com/users/${encodeURIComponent(config.github)}/repos?sort=updated&per_page=100&type=owner`;
    const res=await fetch(url,{signal:controller.signal,headers:{Accept:'application/vnd.github+json'}});
    if(!res.ok)throw new Error('HTTP '+res.status);
    const data=await res.json();if(!Array.isArray(data))throw new Error('Resposta inválida');
    const repos=data.filter(r=>!r.fork&&!r.archived&&r.name.toLowerCase()!==config.github.toLowerCase()&&r.name.toLowerCase()!==`${config.github.toLowerCase()}.github.io`);
    const rank=name=>{const i=config.pinnedRepos.indexOf(name);return i<0?999:i;};repos.sort((a,b)=>rank(a.name)-rank(b.name));
    $('repos').replaceChildren(...repos.slice(0,config.maxRepos).map(createRepo));
    $('repos-status').textContent=repos.length?`${Math.min(repos.length,config.maxRepos)} repositório(s) exibido(s) · GitHub público`:'Nenhum outro projeto público encontrado. Confira o perfil no GitHub.';
  }catch{$('repos-status').textContent='Não foi possível consultar o GitHub agora. Use o link “Ver no GitHub” ou tente atualizar.';}
  finally{clearTimeout(timer);loading=false;$('load-repos').disabled=false;}
}
$('load-repos').addEventListener('click',loadRepos);
if('IntersectionObserver' in window){const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){observer.disconnect();loadRepos();}},{rootMargin:'150px'});observer.observe($('repos-status'));}else loadRepos();
