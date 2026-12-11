"""Original procedural lo-fi loop; no third-party samples. Requires numpy, scipy, ffmpeg."""
import numpy as np
from scipy.signal import butter,sosfilt
from scipy.io.wavfile import write
from pathlib import Path
import subprocess,tempfile
rng=np.random.default_rng(124); sr=44100; bpm=78; beat=60/bpm; dur=beat*64; n=round(dur*sr); mix=np.zeros((n,2))
def add(x,start,pan=0):
    idx=(np.arange(len(x))+round(start*sr))%n
    np.add.at(mix[:,0],idx,x*np.sqrt((1-pan)/2)); np.add.at(mix[:,1],idx,x*np.sqrt((1+pan)/2))
def note(midi,secs,amp=.1):
    t=np.arange(round(secs*sr))/sr; f=440*2**((midi-69)/12); env=(1-np.exp(-t*65))*np.exp(-t*2.1)*np.minimum(1,(secs-t)*12)
    return amp*env*(np.sin(2*np.pi*f*t+.4*np.sin(2*np.pi*f*2*t)*np.exp(-t*3))+.12*np.sin(2*np.pi*f*2.001*t))
chords=[[50,53,57,60,64],[46,53,57,60,62],[48,52,55,59,62],[45,52,55,60,64]]
for bar in range(16):
    chord=chords[bar%4]; start=bar*4*beat
    for i,m in enumerate(chord[1:]):
        add(note(m,3.6*beat,.09),start+i*.024,(-1)**i*.3)
        add(note(m+12,1.7*beat,.025),start+1.5*beat+i*.019,(-1)**i*.4)
    for offset in (0,2.5):add(note(chord[0]-12,1.5*beat,.21),start+offset*beat)
    if bar%2==0:
        for offset,m in [(1.5,chord[3]+12),(3,chord[2]+12)]: add(note(m,1.3*beat,.055),start+offset*beat,.24)
    for offset in (0,2.5):
        t=np.arange(round(.30*sr))/sr; phase=2*np.pi*(48*t+55*(1-np.exp(-t*42))/42)
        add(.3*np.sin(phase)*np.exp(-t*16)*(1-np.exp(-t*300)),start+offset*beat)
    for offset in (1,3):
        t=np.arange(round(.22*sr))/sr; noise=sosfilt(butter(2,[700,5000],fs=sr,btype='bandpass',output='sos'),rng.standard_normal(len(t)))
        add(.10*noise*np.exp(-t*19)+.035*np.sin(2*np.pi*170*t)*np.exp(-t*35),start+offset*beat+.015,-.1)
    for i in range(8):
        t=np.arange(round(.09*sr))/sr; noise=sosfilt(butter(2,6500,fs=sr,btype='highpass',output='sos'),rng.standard_normal(len(t)))
        add((.024 if i%2 else .04)*noise*np.exp(-t*60),start+(i*.5+.04*(i%2))*beat,.35*(-1)**i)
# diffuse short echoes and very quiet filtered texture; circular wrapping keeps the loop seamless
mix+=.12*np.roll(mix[:,::-1],round(.375*beat*sr),axis=0)+.07*np.roll(mix,round(.75*beat*sr),axis=0)
texture=sosfilt(butter(2,[120,2800],fs=sr,btype='bandpass',output='sos'),rng.standard_normal(n));mix+=.003*texture[:,None]
mix=np.tanh(mix*1.8);mix*=.72/max(np.max(abs(mix)),.72)
with tempfile.TemporaryDirectory() as d:
    wav=Path(d)/'loop.wav';write(wav,sr,(mix*32767).astype(np.int16))
    subprocess.run(['ffmpeg','-v','error','-y','-i',str(wav),'-codec:a','libmp3lame','-b:a','128k',str(Path(__file__).resolve().parent.parent / 'assets' / 'audio' / 'crimson-nights.mp3')],check=True)
