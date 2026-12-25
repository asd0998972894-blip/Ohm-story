"""Download the ElevenLabs lines of this episode from saved flow-status JSON files:  python3 fetch_vo.py status1.json [status2.json]"""
import json, subprocess, sys
from pathlib import Path
OUT = Path(__file__).resolve().parent / 'vo'
LINES = {
 'h2':'[excited] ธันชะนก... ปะทะเรด!','r1b':'[excited] เรดได้... สไลม์!','r1c':'[surprised] ส่วนธันชะนก... มนุษย์ธรรมดา?','r2b':'เรดได้พลังดิน!','r2c':'[excited] ส่วนธันชะนก... ไฟ!',
 'r3b':'เรดได้ไม้เบสบอล!','r3c':'[excited] ส่วนธันชะนก... ดาบ!','r4c':'[excited] ส่วนธันชะนก... กบ!','r5b':'[excited] ทั้งคู่ยังไม่มีของแรร์... การันตี!','r5c':'[shouting] เรดได้... อุกกาบาต!','r5d':'[surprised] ส่วนธันชะนก... ก็อุกกาบาต!',
 'f1':'[excited] ธันชะนกเปิดก่อน... ฟันเต็มดาบ!','f2':'เรดสวนด้วยไม้เบสบอล!','f3':'[nervous] เดี๋ยวนะ... สไลม์ฟื้นเลือดเองได้นี่หว่า','f4':'[excited] งั้นเจอไฟ... สไลม์แพ้ไฟ!','f5':'เรดปาหินใส่ หมากัดซ้ำอีก!','f6':'[excited] แลกกันหมัดต่อหมัด ไม่มีใครยอมใคร!',
 'f7':'[shouting] ดาบคริติคอล!','f8':'[nervous] แต่เรดก็... คริติคอลคืน!','f9':'[shouting] ไฟคริติคอล... สามสิบแปด!','f10':'[dramatically] ท่าไม้ตาย... เรียกอุกกาบาต!','f11':'[shouting] ตูม! ลงหัวเรดเต็มๆ!','f12':'[nervous] แต่เรดก็มี... อุกกาบาตเหมือนกัน!',
 'f13':'[shouting] โดนเข้าไป... สี่สิบสาม!','f14':'[nervous] เหลือเลือดแค่... สิบเอ็ด!','f15':'[shouting] ฮึดสุดท้าย... ไฟคริติคอล!','f16':'[dramatically] เกือบแล้ว... แต่เรดปาหินปิดเกม!','w2':'[surprised] สูสีสุดๆ... เรดเหลือเลือดแค่สามสิบแปด!'}
gens, links, words = {}, {}, {}
for f in sys.argv[1:]:
    d = json.loads(Path(f).read_text())
    if 'generations' not in d: d = json.loads(d[0]['text'])
    for g in d['generations']: gens[g['prompt']] = g
    for l in d['generation_links']: links[l['generation_id']] = l['fallback_download_url']
    for m in d.get('media', []): words[m['generation_id']] = m.get('words')
meta = {}
for k, text in LINES.items():
    g = gens.get(text)
    if not g or g['id'] not in links: print('MISSING', k, text, g and g['status']); continue
    subprocess.run(['curl', '-sSf', '-o', str(OUT / f'{k}.mp3'), links[g['id']]], check=True)
    meta[k] = dict(text=text, dur=g['duration_secs'], gen=g['id'], credits=round(g['price']['credits']), words=words.get(g['id']))
(OUT / 'lines_meta.json').write_text(json.dumps(meta, ensure_ascii=False, indent=1))
print(len(meta), 'lines', sum(m['credits'] for m in meta.values()), 'credits')
