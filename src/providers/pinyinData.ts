/** 内置示例词表。读音无声调，分数只用于候选排序。 */
export const LEXICON: ReadonlyArray<readonly [string, string, number]> = [
  ["nihao", "你好", 220],
  ["nihao", "你号", 40],
  ["ninhao", "您好", 200],
  ["xiexie", "谢谢", 210],
  ["xiexieni", "谢谢你", 180],
  ["duibuqi", "对不起", 160],
  ["meiguanxi", "没关系", 150],
  ["haode", "好的", 200],
  ["shoudao", "收到", 220],
  ["shoudao", "受到", 50],
  ["zhidao", "知道", 170],
  ["mingbai", "明白", 150],
  ["zhongguo", "中国", 200],
  ["beijing", "北京", 160],
  ["shanghai", "上海", 160],
  ["xian", "西安", 180],
  ["xian", "先", 70],
  ["jintian", "今天", 190],
  ["mingtian", "明天", 190],
  ["zuotian", "昨天", 150],
  ["tianqi", "天气", 140],
  ["henhao", "很好", 140],
  ["kaihui", "开会", 180],
  ["huiyi", "会议", 170],
  ["xiangmu", "项目", 180],
  ["yijing", "已经", 170],
  ["wancheng", "完成", 180],
  ["gongzuo", "工作", 160],
  ["jihua", "计划", 140],
  ["baogao", "报告", 140],
  ["wendang", "文档", 140],
  ["daima", "代码", 140],
  ["zhushi", "注释", 160],
  ["fanyi", "翻译", 130],
  ["bangzhu", "帮助", 150],
  ["wenti", "问题", 170],
  ["meiyou", "没有", 180],
  ["women", "我们", 200],
  ["nimen", "你们", 160],
  ["tamen", "他们", 150],
  ["zhege", "这个", 180],
  ["nage", "那个", 140],
  ["fangan", "方案", 160],
  ["keyi", "可以", 180],
  ["yinggai", "应该", 120],
  ["qing", "请", 160],
  ["chashou", "查收", 150],
  ["youjian", "邮件", 150],
  ["qingwen", "请问", 140],
  ["mashang", "马上", 130],
  ["yihou", "以后", 110],
  ["xianzai", "现在", 150],
  ["tongyi", "同意", 120],
  ["shenme", "什么", 160],
  ["zenme", "怎么", 150],
  ["weishenme", "为什么", 140],
  ["yige", "一个", 150],
  ["meiyou", "没有", 180],
  ["wo", "我", 230],
  ["ni", "你", 230],
  ["nin", "您", 160],
  ["ta", "他", 180],
  ["ta", "她", 150],
  ["men", "们", 80],
  ["de", "的", 240],
  ["shi", "是", 230],
  ["le", "了", 210],
  ["ma", "吗", 120],
  ["ne", "呢", 60],
  ["ba", "吧", 60],
  ["bu", "不", 220],
  ["zai", "在", 180],
  ["you", "有", 180],
  ["mei", "没", 140],
  ["hen", "很", 140],
  ["ye", "也", 120],
  ["dou", "都", 120],
  ["jiu", "就", 110],
  ["hai", "还", 100],
  ["yao", "要", 120],
  ["hui", "会", 120],
  ["neng", "能", 80],
  ["ge", "个", 100],
  ["he", "和", 100],
  ["zai", "再", 40],
  ["dao", "到", 80],
  ["shang", "上", 80],
  ["xia", "下", 70],
  ["lai", "来", 80],
  ["qu", "去", 80],
  ["kan", "看", 70],
  ["shuo", "说", 70],
  ["xie", "写", 70],
  ["zuo", "做", 70],
];

/** 音节到常用字。只收录有把握的读音，供词表没收录时回退。 */
export const SYLLABLE_CHARS = `
a:啊,阿;ai:爱,矮;an:安,按;ang:昂;ao:奥
ba:把,吧;bai:白,百;ban:办,半;bang:帮;bao:报,包;bei:被,北;ben:本;bi:比,必
bian:边,变;biao:表;bie:别;bing:并;bo:波;bu:不,部
cai:才;can:参;cao:草;ce:策;ceng:层;cha:查;chang:长,常;chao:超;che:车;chen:陈
cheng:成;chi:吃;chong:重;chou:抽;chu:出;chuan:传;chuang:创;chun:春;ci:次;cong:从;cuo:错
da:大,打;dai:带;dan:但;dang:当;dao:到,道;de:的,得;deng:等;di:地,第;dian:点,电
diao:调;ding:定;dong:东,动;dou:都;du:读,度;duan:段;dui:对;dun:顿;duo:多
e:额;en:恩;er:而,二
fa:发,法;fan:反;fang:方,放;fei:非;fen:分;feng:风;fou:否;fu:服
gai:改;gan:感;gang:刚;gao:高;ge:个,各;gei:给;gen:跟;geng:更;gong:工,公;gou:够
gu:古;gua:挂;guan:关,管;guang:光;gui:贵;guo:国,过
hai:还,海;han:汉;hang:航;hao:好,号;he:和,合;hei:黑;hen:很;hong:红;hou:后
hu:护;hua:话,化;huai:坏;huan:换;huang:黄;hui:会,回;huo:或,活
ji:机,己;jia:家,加;jian:见,间;jiang:将;jiao:叫;jie:接,结;jin:进,今;jing:经,京
jiu:就,九;ju:句;jue:决;jun:军
kai:开;kan:看;kao:考;ke:可;ken:肯;kong:空;kou:口;kuai:快
lai:来;lao:老;le:了;lei:类;li:里,力;lian:连;liang:两;liao:了;lin:林;ling:领;liu:六
long:龙;lou:楼;lu:路;lv:绿;lue:略;lun:论;luo:落
ma:吗,马;mai:买;man:满;mang:忙;mao:毛;me:么;mei:没,美;men:们;meng:梦
mian:面;miao:秒;min:民;ming:明,名;mo:末;mu:目
na:那,拿;nan:难;ne:呢;nei:内;neng:能;ni:你,泥,尼;nian:年;niang:娘;nin:您;ning:宁
nv:女;nuan:暖
o:哦;ou:偶
pa:怕;pai:排;pan:判;pao:跑;pei:配;peng:朋;pi:批;pian:片;piao:票;pin:品;ping:平;po:破;pu:普
qi:其,起;qian:前,钱;qiang:强;qiao:桥;qie:且;qin:亲;qing:请,清;qiu:求;qu:去,取;quan:全;que:却
ran:然;rang:让;re:热;ren:人;reng:仍;ri:日;rong:容;ru:如;ruan:软;run:润;ruo:若
san:三;se:色;sha:沙;shan:山;shang:上;shao:少;she:设;shei:谁;shen:什,深;sheng:生
shi:是,时,事;shou:收,手;shu:书;shuo:说;si:四;song:送;su:素;suan:算;sui:随;suo:所
ta:他,她,它;tai:太;tan:谈;tang:堂;tao:讨;te:特;ti:提;tian:天;tiao:条;ting:听;tong:同
tou:头;tu:图;tuan:团;tui:推;tuo:脱
wa:瓦;wai:外;wan:完,万;wang:望;wei:为,位;wen:问,文;wo:我,窝;wu:无,五
xi:西,系;xia:下;xian:先,现;xiang:想,向;xiao:小;xie:写,谢;xin:新,心;xing:行,星
xiu:修;xu:需;xuan:选;xue:学;xun:寻
ya:压;yan:眼;yang:样;yao:要;ye:也;yi:一,以,已;yin:因;ying:应;yong:用;you:有,又
yu:与,于;yuan:元;yue:月;yun:运
za:杂;zai:在,再;zao:早;ze:则;zen:怎;zeng:增;zhan:站;zhang:张;zhao:找;zhe:这;zhen:真
zheng:正;zhi:知,只;zhong:中,重;zhou:周;zhu:主,住;zhuan:转;zhuang:装;zhui:追;zhun:准
zhuo:桌;zi:子,自;zong:总;zou:走;zu:组;zui:最;zuo:做,作
`.trim();
