"""Potong dua rakaman ElevenLabs menjadi satu fail setiap baris, pada titik paling senyap, dan tulis project.json."""
import json, subprocess, pathlib
import numpy as np, soundfile as sf
D = pathlib.Path(__file__).parent
def load(n):
    subprocess.run(["ffmpeg","-v","error","-y","-i",D/f"audio/{n}.mp3","-ac","1","-ar","44100",f"/tmp/{n}.wav"],check=True)
    return sf.read(f"/tmp/{n}.wav")[0]
SR=44100
A={n:load(n) for n in("hadi","vyrantinie")}
def quiet(a,lo,hi):
    w=int(.02*SR); best=min(range(int(lo*SR),min(int(hi*SR),len(a)-w),w//2),key=lambda i:np.abs(a[i:i+w]).mean())
    print(f"  potong {best/SR:.2f}s aras {np.abs(a[best:best+w]).mean():.4f}"); return best+w//2
H=[(4.35,4.85),(6.45,6.9),(9.25,9.6),(12.45,12.9),(18.4,18.95),(24.75,25.2),(26.95,27.3)]
h=[0]+[quiet(A["hadi"],*x) for x in H]+[len(A["hadi"])]
v=[0,quiet(A["vyrantinie"],6.2,6.7),len(A["vyrantinie"])]
seg={}
for k,i in zip(["l1","l2","l3","l4","l6","l7","l8","l10"],range(8)): seg[k]=A["hadi"][h[i]:h[i+1]]
seg["l5"],seg["l9"]=A["vyrantinie"][:v[1]],A["vyrantinie"][v[1]:]
T=[("l1",.4,"Ini Mellow. Dah tiga hari badan dia gatal, kulit pun bersisik!"),
("l2",.45,"Mellow terus pergi hospital."),
("l3",.7,"Awak tak sakit. Mungkin stres sahaja."),
("l4",.7,"Stres? Mellow balik, mengadu dekat mak."),
("l5",.6,"Mellow... sebenarnya mak ada rahsia. Tapi kita kena buat DNA test."),
("l6",.6,"Esoknya, keputusan keluar. Rupa-rupanya, Mellow keturunan... cicak kucing!"),
("l7",1.1,"Malam tu, bulan mengambang. Tiba-tiba... Mellow jadi separuh kucing, separuh serigala!"),
("l8",1.2,"Mak! Apa dah jadi ni?!"),
("l9",.6,"Kamu kena pergi Pantai Timur, cari gula nisan. Itu sahaja cara nak hilangkan sumpahan!"),
("l10",.8,"Maka bermulalah pengembaraan Mellow, mencari gula nisan.")]
lines=[];t=0
for k,gap,text in T:
    a=seg[k]; f=int(.008*SR); a[:f]*=np.linspace(0,1,f); a[-f:]*=np.linspace(1,0,f)
    sf.write(D/f"audio/{k}.wav",a,SR,subtype="PCM_16")
    on=np.flatnonzero(np.abs(a)>.01); d=(on[-1]-on[0])/SR+.08
    t=round(t+gap,2); lines.append(dict(id=k,at=t,text=text,file=f"projects/{D.name}/audio/{k}.wav")); t+=d
f=D/"project.json"
old=json.loads(f.read_text()) if f.exists() else {}
p={"slug":D.name,"title":"Mellow dan Gula Nisan","composition":"MellowGulaNisan","fps":30,"seconds":int(t+2.8),"width":1080,"height":1920,"language":"ms",
"voice":{"engine":"elevenlabs","izin":"28 Dis 2026: 'ok guna Hadi dan Vyrantinie, 1 versi je' (301 kredit, suara sahaja)","elevenlabs":{"voice_id":"J7ugyyiFOUHAEhlwZk7R","model":"eleven_v4"}},
"lines":lines,
"music":{"url":"https://assets.mixkit.co/music/1168/1168.mp3","credit":"\"Coffee or Tea\" oleh Michael Ramir C. (Mixkit #1168)","license":"Mixkit Stock Music Free License","bpm":103.4,"start_near":10.0,"db":-14,"duck_db":-9,"fade_out":2},
"cues":old.get("cues",[]),"cover_at":36,
"rocketbox":["Medical_Male_03","m_idle_neutral_01","m_gestic_talk_neutral_01","m_gestic_shrug_01"]}
f.write_text(json.dumps(p,ensure_ascii=False,indent=2)+"\n")
