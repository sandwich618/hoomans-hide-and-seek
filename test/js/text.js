// 中文與英文文字。html 裡用 data-i（文字）與 data-l（按鈕的無障礙名稱）對應。
const T={
 zh:{html:'zh-Hant',other:'EN',lang:'Switch to English',stage:'3D 遊戲畫面',help:'怎麼玩',sound:'聲音',fscr:'全螢幕',unfull:'離開全螢幕',noise:'你發出的聲音',
  goal:'在貓咪的夢境中，找到鬧鐘，叫醒貓咪',move:'移動',look:'轉動視角',jump:'跳躍、攀爬',low:'蹲低',slow:'慢走',use:'互動',laser:'紅外線筆',
  exc:'外圈是貓咪的興奮值。越滿，牠越敏銳、追得越快；躲好就會慢慢下降。',
  paused:'暫停',resume:'繼續',reroom:'換個房間',home:'首頁',again:'再玩一次',find:'在貓咪的夢境中，找到鬧鐘，叫醒貓咪',mistake:'貓咪以為自己看錯了',guard:'善用道具把貓咪引開',
  win:'成功逃出夢境',tip:'建議另開瀏覽器遊玩，享最佳遊戲體驗',winS:(m,s)=>`花了 ${m?m+' 分 ':''}${s} 秒`,lose:'被抓到了',loseS:'別想逃，你是貓咪的了',
  fetch:'準備房間…',laserM:'移動游標，指揮紅外線光點',laserT:'輕點地板，光點就會移過去',net:'房間沒有載入成功，請檢查網路後再按一次 PLAY',load:'佈置客廳…',fur:'梳理每一根毛…',enter:'進入客廳…',fail:'這個瀏覽器無法啟動 3D 畫面，請改用新版 Chrome、Safari 或 Edge。',
  act:{remote:'打開電視',projector:'打開投影機',computer:'打開電腦',phone:'撥電話',laser:'拿起紅外線筆',ball:'推',clock:'按下鬧鐘',robot:'轉緊發條',light:'開關壁燈',can:'打開罐頭',bubble:'拿起泡泡槍',nip:'抱起貓草包',shove:'把貓草包推下去',drop:'放下貓草包',down:'放下'},
  moonM:'月亮亮起：躲在暗處，貓咪比較看不到你',oddM:'貓咪覺得那東西怪怪的，先停一下再推',pushM:'小東西可以推著走，想爬上去就用跳的',full:'雙手抱著東西爬不上去，先放下吧',
  nipM:'放在地上，貓咪聞到就會過來打滾',gunM:'按按鈕噴泡泡，貓咪會追著泡泡跑',gun:'泡泡槍',
  mood:{sit:'發呆中',sleep:'睡覺中',bug:'玩耍中',belly:'打滾中',nip:'貓草打滾中',eat:'吃罐頭中',walk:'散步中',ball:'玩球中',notice:'發現你了',watch:'盯著你看',chase:'追過來了',search:'在找你',lure:'分心中',heed:'過來查看了',guard:'守著鬧鐘',top:'居高臨下'}},
 en:{html:'en',other:'中',lang:'切換成中文',stage:'3D game view',help:'How to play',sound:'Sound',fscr:'Full screen',unfull:'Leave full screen',noise:'The noise you make',
  goal:'Inside the cat’s dream, find the alarm clock and wake the cat',move:'Move',look:'Look around',jump:'Jump, climb',low:'Crouch',slow:'Sneak',use:'Interact',laser:'Laser pen',
  exc:'The ring is the cat’s excitement. The fuller it gets, the sharper and faster the cat. Hide, and it slowly drops.',
  paused:'Pause',resume:'Resume',reroom:'New room',home:'Home',again:'Play again',find:'Inside the cat’s dream, find the alarm clock and wake the cat',mistake:'The cat thinks it imagined you',guard:'Make good use of items to lure the cat away',
  win:'You escaped the dream',tip:'Open in its own browser window for the best experience',winS:(m,s)=>`It took ${m?m+' min ':''}${s} s`,lose:'Caught',loseS:'No escape. You belong to the cat now',
  fetch:'Getting the room ready…',laserM:'Move the pointer to steer the laser dot',laserT:'Tap the floor to send the laser dot there',net:'The room didn’t load. Check your connection and press PLAY again',load:'Setting up the living room…',fur:'Brushing every hair…',enter:'Stepping inside…',fail:'This browser can’t start the 3D view. Please use a recent Chrome, Safari or Edge.',
  act:{remote:'Turn on the TV',projector:'Turn on the projector',computer:'Turn on the computer',phone:'Call the phone',laser:'Pick up the laser pen',ball:'Push',clock:'Hit the alarm clock',robot:'Wind up the robot',light:'Flip the light switch',can:'Open the tuna can',bubble:'Pick up the bubble gun',nip:'Pick up the catnip',shove:'Push the catnip off',drop:'Put down the catnip',down:'Put down'},
  moonM:'Moon lit: in the dark, the cat can hardly see you',oddM:'The cat finds that thing odd. Wait a bit before pushing again',pushM:'Small things can be pushed along. Jump to get on top',full:'Your arms are full. Put it down to climb',
  nipM:'Put it on the floor. When the cat smells it, it comes to roll in it',gunM:'Press the button to blow bubbles. The cat runs after them',gun:'Bubble gun',
  mood:{sit:'Daydreaming',sleep:'Sleeping',bug:'Playing',belly:'Rolling around',nip:'Rolling in catnip',eat:'Eating tuna',walk:'Strolling',ball:'Playing with a ball',notice:'It saw you',watch:'Staring at you',chase:'Chasing you',search:'Looking for you',lure:'Distracted',heed:'Coming to check',guard:'Guarding the clock',top:'Watching from above'}}};
let cur='zh'; try{cur=localStorage.getItem('hooman-lang')||(/^zh/i.test(navigator.language||'zh')?'zh':'en');}catch{} if(!T[cur])cur='zh';
export const t=k=>T[cur][k]; export const lang=()=>cur;
export const applyText=()=>{document.documentElement.lang=t('html');for(const e of document.querySelectorAll('[data-i]'))e.textContent=t(e.dataset.i);for(const e of document.querySelectorAll('[data-l]')){e.setAttribute('aria-label',t(e.dataset.l));if(e.tagName==='BUTTON')e.title=t(e.dataset.l);}document.querySelector('#bLang').textContent=t('other');};
export const flip=()=>{cur=cur==='zh'?'en':'zh';try{localStorage.setItem('hooman-lang',cur);}catch{}applyText();};
