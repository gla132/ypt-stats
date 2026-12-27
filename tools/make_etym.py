"""vocab/etym.json 만들기: 단어 → 어원 분해(접두어+어근)와 동의어.
  - 접두어 분해: 'MD33000 접두어' 챕터(=접두어 묶음)별 후보 형태로 앞부분을 자름. 다른 단어장은 같은 철자가 접두어 단어장에 있으면 그 결과를 씀.
  - 어근 풀이: 아래 ROOTS 표에 있는 어근만 붙임(없으면 뜻 풀이 생략).
  - 동의어: 이 앱 단어장 전체(6천 단어)에서 한글 뜻 조각이 같은 영어 단어.
사용: python tools/make_etym.py   (words.json이 바뀌면 다시 실행)
"""
import json, re
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent

# 접두어: 이름 → (뜻, 외우는 법)
P = {
 'ab': ('떨어져, 멀리 (away)', 'ab = 어웨이(away)! 손에서 떨어져 나가는 느낌'),
 'a': ('~쪽으로 / 아닌', 'ad-가 줄어든 모양(~쪽으로). 뒤 글자에 따라 ac·af·ag처럼 겹쳐 쓰기도 해요'),
 'ad': ('~쪽으로, ~에 (to)', '화살이 과녁 쪽(ad)으로 날아가는 모습. 뒤 글자가 겹치면 ac·af·ag·al·an·ap·ar·as·at로 바뀜'),
 'be': ('완전히 / ~하게 만들다', 'be = 완전히 ~이 되게. 동사를 만드는 접두어'),
 'circum': ('둘레에, 빙 둘러', '서커스(circus) 천막처럼 빙 둘러 있는 모양'),
 'co': ('함께 (together)', 'co = 코(함께)! 코치·코워커처럼 같이'),
 'com': ('함께, 완전히', 'com = 컴퍼니(company)처럼 함께 모인 모양'),
 'con': ('함께, 완전히', 'con = 컨센서스처럼 함께. 같이 모이면 힘이 강해져 "완전히"의 뜻도'),
 'contra': ('반대로 (against)', 'contra = 콘트라(contrast) 반대편에 서는 모양'),
 'counter': ('반대로, 맞서', 'counter = 카운터펀치처럼 맞받아치는 모양'),
 'de': ('아래로 / 떨어져 / 반대', 'de = 디(down)! 아래로 내려가거나 없애는 방향'),
 'di': ('떨어져, 따로', 'di = 둘로 갈라지는 모양(di=2)'),
 'dis': ('떨어져 / 아닌', 'dis = 따로 떨어뜨리거나 반대로 만들기(disappear=사라지다)'),
 'em': ('안으로 / ~하게 만들다', 'en-이 b·p·m 앞에서 em으로 바뀐 것. 안으로 넣거나 ~로 만들기'),
 'en': ('안으로 / ~하게 만들다', 'en = 안으로 넣기, 동사 만들기(enlarge=크게 하다)'),
 'e': ('밖으로 (out)', 'ex-가 줄어든 모양. 밖으로 나가는 방향'),
 'ex': ('밖으로 (out)', 'ex = 엑시트(exit)! 밖으로 나가는 문. 뒤 글자에 따라 e·ef·ec로 바뀜'),
 'il': ('아닌 (not)', 'in-이 l 앞에서 il로 바뀐 것: 부정(illegal=불법의)'),
 'im': ('아닌 / 안으로', 'in-이 b·m·p 앞에서 im으로. 부정 또는 안으로'),
 'ir': ('아닌 (not)', 'in-이 r 앞에서 ir로: 부정(irregular=불규칙한)'),
 'in': ('아닌 (not) / 안으로', 'in = 인(안)으로 들어가기 + 부정(not). 단어의 뜻으로 구분'),
 'inter': ('~사이에 (between)', 'inter = 인터넷(inter-net)처럼 사이를 잇는 것'),
 'ob': ('~에 맞서 / 향해', 'ob = 앞에 막아서는 오브젝트(object) 같은 방해물'),
 'over': ('넘어서, 지나치게', 'over = 오버! 선을 넘는 모양'),
 'out': ('밖으로 / 능가하여', 'out = 아웃! 밖으로, 상대를 넘어서는 모양'),
 'per': ('완전히, 통과해서', 'per = 퍼펙트(perfect)처럼 끝까지 완전히 통과'),
 'pre': ('미리, 앞서 (before)', 'pre = 프리뷰(preview)처럼 먼저'),
 'pro': ('앞으로 / 찬성하여', 'pro = 프로(앞서가는 사람), 프로젝트(앞으로 던진 것)'),
 're': ('다시 / 뒤로', 're = 리플레이(replay)처럼 다시, 되돌아'),
 'se': ('떨어져, 따로', 'se = 따로 떼어 놓는 모양(separate)'),
 'sub': ('아래에', 'sub = 서브웨이(지하철)처럼 아래'),
 'super': ('위에, 넘어서', 'super = 슈퍼맨처럼 위로 뛰어넘는 모양'),
 'sur': ('위에, 넘어서', 'super-의 변형(surface=겉면 위)'),
 'un': ('아닌 (not) / 원래대로', 'un = 언(not)! 부정, 또는 풀어 원래대로(undo)'),
 'under': ('아래에, 불충분하게', 'under = 언더그라운드(지하)처럼 아래, 모자라게'),
 'a_not': ('아닌, ~없는 (not)', 'a/an = 아니다! 그리스어 부정(atheist=신이 없다는 사람)'),
 'an': ('아닌, ~없는 (not)', 'a-가 모음 앞에서 an으로(anarchy=지배자 없음)'),
 'ante': ('앞에 (before)', 'ante = 포커의 앤티(판돈을 앞에 내기)'),
 'anti': ('반대하는 (against)', 'anti = 안티팬처럼 반대'),
 'ana': ('위로 / 거꾸로 / 다시', 'ana = 거꾸로 올려 보기(analysis=낱낱이 풀어봄)'),
 'apo': ('떨어져 (away)', 'apo = 멀리 떨어진 곳(apology=말로 떼어 내기)'),
 'eu': ('좋은, 잘 (good)', 'eu = 유레카! 좋은 것'),
 'extra': ('밖의, 지나친', 'extra = 엑스트라(바깥의 사람·여분)'),
 'for': ('금지 / 멀리', 'for = 포기(forget, forgo): 멀리 놓아 버림'),
 'multi': ('많은', 'multi = 멀티플렉스처럼 여러 개'),
 'neo': ('새로운', 'neo = 네오(매트릭스 주인공 "새 사람")'),
 'non': ('아닌 (not)', 'non = 논(not)! 부정'),
 'omni': ('모든', 'omni = 옴니버스처럼 모든 것'),
 'pan': ('모두', 'pan = 판데믹처럼 전체'),
 'ac': ('~쪽으로 (ad-)', 'ad-가 c 앞에서 ac로(accept=~쪽으로 받다)'),
 'af': ('~쪽으로 (ad-)', 'ad-가 f 앞에서 af로'), 'ag': ('~쪽으로 (ad-)', 'ad-가 g 앞에서 ag로'),
 'al': ('~쪽으로 (ad-)', 'ad-가 l 앞에서 al로'), 'ap': ('~쪽으로 (ad-)', 'ad-가 p 앞에서 ap로'),
 'ar': ('~쪽으로 (ad-)', 'ad-가 r 앞에서 ar로'), 'as': ('~쪽으로 (ad-)', 'ad-가 s 앞에서 as로'),
 'at': ('~쪽으로 (ad-)', 'ad-가 t 앞에서 at로'),
 'col': ('함께 (con-)', 'con-이 l 앞에서 col로'), 'cor': ('함께 (con-)', 'con-이 r 앞에서 cor로'),
 'ef': ('밖으로 (ex-)', 'ex-가 f 앞에서 ef로'), 'ec': ('밖으로 (ex-)', 'ex-의 변형'),
 'oc': ('~에 맞서 (ob-)', 'ob-가 c 앞에서 oc로'), 'op': ('~에 맞서 (ob-)', 'ob-가 p 앞에서 op로'),
 'sus': ('아래에 (sub-)', 'sub-의 변형'), 'sup': ('아래에 (sub-)', 'sub-가 p 앞에서 sup으로'),
 'suc': ('아래에 (sub-)', 'sub-가 c 앞에서 suc로'), 'suf': ('아래에 (sub-)', 'sub-가 f 앞에서 suf로'),
}
# 챕터 → 접두어 후보(긴 것 먼저 시도)
CH = {1:['abs','ab'],2:['ab','ac','a'],3:['ad'],4:['af','ag','al','ad'],5:['an','ap','ar','as','at','ad','a'],6:['ar','as','at','ad','a'],
 7:['a_not','an'],8:['be'],9:['circum','co'],10:['com','co'],11:['con'],12:['con'],13:['con'],14:['contra','counter'],
 15:['de'],16:['de'],17:['de','di'],18:['dis'],19:['em'],20:['en'],21:['ef','ec','e','el'],22:['ex'],
 23:['il','im','ir','in'],24:['in'],25:['in'],26:['im','in','il'],27:['in'],28:['in'],29:['inter','en'],30:['ob','oc','op'],
 31:['over'],32:['out'],33:['per'],34:['pre'],35:['pro'],36:['pro','re'],37:['re'],38:['re'],39:['se','sub','suc','sus'],
 40:['super','sur'],41:['un'],42:['under','un'],43:['ante','anti','ana','apo','an'],44:['eu','extra','for'],45:['multi','neo','non','omni','pan']}
FORM = {'abs':'ab','a_not':'a_not'}
# 어근: 철자 → 뜻 (접두어 뒤 줄기가 이 철자로 시작하면 풀이)
# 철자만 겹치고 실제 어원이 다른 단어(12-27 검수): 어근 풀이를 붙이지 않음
BAD_ROOT = set('embellish overcast occidental concur recur indomitable inherit belated dilate reluctant administer eminent imminent prominent reminiscent undermine commonplace denote compact impact proportional preposterous reprimand compunction expunge abridge override disciple disentangle absolve console consolidate insolent insolvent obsolete resolute consummate contingent extinct devastate reverence sever abstruse befall deliberate anomalous'.split())
ROOTS = {
 'dict':'말하다','dic':'말하다','duc':'이끌다','duct':'이끌다','ven':'오다','vent':'오다','vert':'돌리다','vers':'돌리다','ject':'던지다',
 'pos':'놓다','pon':'놓다','tend':'뻗다','tens':'뻗다','tain':'잡다','ten':'잡다','tin':'잡다','ced':'가다','ceed':'가다','cess':'가다',
 'scrib':'쓰다','script':'쓰다','spec':'보다','spect':'보다','port':'나르다','mit':'보내다','miss':'보내다','fer':'나르다','press':'누르다',
 'pel':'몰다','puls':'몰다','plic':'접다','ply':'접다','gress':'걷다','grad':'걷다','cur':'달리다','curs':'달리다','cap':'잡다','cept':'잡다',
 'ceiv':'잡다','claim':'외치다','clam':'외치다','clud':'닫다','clus':'닫다','flu':'흐르다','flux':'흐르다','jur':'맹세·법','lect':'고르다·읽다',
 'leg':'법·읽다','log':'말·학문','mov':'움직이다','mot':'움직이다','nounc':'알리다','pend':'매달다','pens':'매달다','plet':'채우다','rupt':'깨다',
 'sect':'자르다','sist':'서다','stat':'서다','stit':'서다','stru':'짓다','struct':'짓다','tract':'끌다','vis':'보다','vid':'보다','voc':'부르다',
 'vok':'부르다','volv':'굴리다','tort':'비틀다','gen':'낳다·종류','graph':'쓰다','cred':'믿다','fact':'만들다','fect':'만들다','fic':'만들다',
 'fid':'믿다','form':'모양','frag':'깨다','junct':'잇다','junc':'잇다','lev':'올리다','liber':'자유','man':'손','mem':'기억','mort':'죽음',
 'nat':'태어나다','nov':'새로운','ped':'발','sens':'느끼다','sent':'느끼다','sol':'혼자','son':'소리','tact':'만지다','tang':'만지다',
 'terr':'땅','urb':'도시','vit':'삶','viv':'삶','cert':'확실','cid':'자르다·떨어지다','cis':'자르다','cide':'죽이다','fin':'끝','fus':'붓다',
 'hab':'가지다','hib':'가지다','hes':'붙다','her':'붙다','cogn':'알다','nom':'이름','nym':'이름','phon':'소리','pun':'벌','quest':'구하다',
 'quir':'구하다','rog':'묻다','rect':'바른','reg':'다스리다','sembl':'닮다','simil':'닮다','sum':'취하다','sumpt':'취하다','temp':'시간',
 'tribu':'주다','trib':'주다','val':'가치','vail':'가치','ver':'진실','vor':'먹다','vulg':'대중','ag':'행하다','act':'행하다','am':'사랑',
 'anim':'마음·생명','ann':'해','enn':'해','aud':'듣다','bene':'좋은','bell':'전쟁','brev':'짧은','cad':'떨어지다','cas':'떨어지다','capit':'머리',
 'cord':'마음','corp':'몸','cur':'돌보다','dom':'집·지배','don':'주다','dur':'단단한·지속','equ':'같은','err':'헤매다','fall':'속이다','fort':'강한',
 'frat':'형제','grat':'기쁜','hum':'사람·땅','ident':'같은','labor':'일','lat':'옮기다','luc':'빛','lum':'빛','magn':'큰','mal':'나쁜',
 'mar':'바다','mater':'어머니','medi':'가운데','migr':'옮기다','min':'작은','mir':'놀라다','mod':'척도','mon':'경고하다','mun':'의무·선물',
 'nect':'묶다','nex':'묶다','noc':'해롭다','nox':'해롭다','not':'알다','ocul':'눈','ord':'순서','pac':'평화','path':'감정·병',
 'pater':'아버지','patr':'아버지','plen':'가득','popul':'사람들','prim':'첫째','psych':'마음','quer':'묻다','rid':'웃다','ris':'웃다',
 'rod':'갉다','sacr':'신성한','sat':'충분','sci':'알다','sequ':'따르다','secu':'따르다','serv':'지키다','sign':'표시','simul':'닮다',
 'somn':'잠','soph':'지혜','spir':'숨쉬다','tele':'먼','tempor':'시간','theo':'신','therm':'열','tox':'독','trans':'넘어','turb':'어지럽히다',
 'ultim':'마지막','uni':'하나','vac':'비다','van':'헛된','vas':'가다','ven':'오다','verb':'말','vict':'이기다','vinc':'이기다','vol':'바라다','zo':'동물',
}
GERMANIC = {8, 31, 32, 41, 42}
EXCLUDE = {'intuition', 'benefactor', 'benevolent', 'benediction'}   # 엉터리로 잘리는 단어

def norm_gloss(g):
    toks = re.split(r'[,;]', g.split(';')[0])   # 첫 번째 뜻(;앞)만
    out = []
    for t in toks:
        t = re.sub(r'\(.*?\)|~|\s+', ' ', t).strip()
        t = re.sub(r'^(을|를|에|이|가) ', '', t)
        if len(t.replace(' ', '')) >= 2: out.append(t)
    return out

def root_of(stem):
    stem = stem.lower()
    best = None
    for r in ROOTS:
        if stem.startswith(r) and len(r) >= 2 and (best is None or len(r) > len(best)): best = r
    return best

# 동의어인데 단어장에 뜻이 없는 단어(직접 적음)
EXTRA_MEAN = {'capitalize': '이용하다, 기회로 삼다; 대문자로 쓰다', 'sardonic': '냉소적인, 비꼬는', 'symmetric': '대칭적인, 균형 잡힌'}

def main():
    d = json.loads((ROOT / 'vocab/words.json').read_text(encoding='utf-8'))
    out = {}
    allw = {re.sub(r'\(.*?\)', '', w).lower().strip() for st in d['sets'] for c in st['ch'] for w, g in c['w']}
    pre_set = next(s for s in d['sets'] if s['id'].endswith('접두어'))
    for ch in pre_set['ch']:
        cands = CH.get(ch['n'], [])
        for w, g in ch['w']:
            word = re.sub(r'\(.*?\)', '', w).lower().strip()
            if word in EXCLUDE or '-' in word or ' ' in word: continue
            for c in cands:
                form = 'ab' if c == 'abs' else c
                pre = 'a' if c == 'a_not' else c
                if word.startswith(pre) and len(word) - len(pre) >= 3:
                    stem = word[len(pre):]
                    key = 'a_not' if c == 'a_not' else form
                    e = {'p': pre, 'k': key, 's': stem}
                    r = root_of(stem)
                    # 라틴계 접두어는 어근을 알거나 줄기가 단어장에 있는 단어일 때만 분해 (엉터리 분해 방지)
                    if ch['n'] not in GERMANIC and not r and not (stem in allw or stem + 'e' in allw or stem.rstrip('e') in allw): continue
                    if r and word not in BAD_ROOT: e['r'] = [r, ROOTS[r]]
                    out.setdefault(word, e)
                    break
    # 동의어: 같은 한글 뜻 조각
    inv = {}
    for s in d['sets']:
        for ch in s['ch']:
            for w, g in ch['w']:
                word = re.sub(r'\(.*?\)', '', w).lower().strip()
                if ' ' in word: continue
                for t in norm_gloss(g): inv.setdefault(t, set()).add(word)
    syn = {}
    for t, ws in inv.items():
        if 2 <= len(ws) <= 6:
            for w in ws: syn.setdefault(w, {}).update({o: 1 for o in ws if o != w})
    n_syn = 0
    for w, m in syn.items():
        out.setdefault(w, {})['y'] = sorted(m)[:5]; n_syn += 1
    pre_names = {e['k'] for e in out.values() if 'k' in e}
    prefixes = {k: list(P[k]) for k in pre_names}
    (ROOT / 'vocab/etym.json').write_text(json.dumps({'pre': prefixes, 'm': EXTRA_MEAN, 'w': out}, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    print('어원', sum('p' in e for e in out.values()), '어근풀이', sum('r' in e for e in out.values()), '동의어', n_syn, '접두어', len(prefixes))

main()
