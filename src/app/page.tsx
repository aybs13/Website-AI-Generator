import Link from "next/link";
// Gaya halaman muka dipisah agar tidak ikut terunduh oleh website hasil.
// Next.js memuat berkas ini hanya pada rute ini.
import "./beranda.css";
import GerakBeranda from "@/components/GerakBeranda";
import TemaCincin from "@/components/TemaCincin";
import TombolMode from "@/components/TombolMode";
import { THEMES, THEME_IDS } from "@/lib/themes";


const JUDUL = ["Punya", "website", "sendiri,", "cukup", "dengan", "bercerita."];

const ALUR: [string, string][] = [
  ["Ceritakan usaha", "Enam pertanyaan dalam bahasa sehari-hari: nama, bidang, produk, keunggulan, wilayah, WhatsApp."],
  ["Susun instruksi", "Jawabanmu dirangkai menjadi instruksi terstruktur untuk model bahasa."],
  ["Bangkitkan konten", "Model mengisi struktur data — judul, deskripsi, katalog — bukan menulis HTML."],
  ["Validasi skema", "Keluaran diperiksa terhadap skema. Yang tidak lolos ditolak dan diminta ulang otomatis, hingga tiga kali percobaan."],
  ["Petakan komponen", "Setiap bagian dipasangkan ke komponen yang sudah teruji, dengan tema pilihan."],
  ["Pratinjau & simpan", "Website tampil sebagai pratinjau di dalam sistem dan tersimpan beserta riwayat versinya."],
];

function Panah() {
  return (
    <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor"
      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 10h11M10.5 5.5 15 10l-4.5 4.5" />
    </svg>
  );
}

export default function Beranda() {
  return (
    <div className="mkt">
      <GerakBeranda />

      {/* ============================ NAV ============================ */}
      <header className="mkt-nav-wadah">
        <nav className="mkt-nav">
          <Link href="/" className="mkt-merek">
            <span className="mkt-lambang" aria-hidden="true">
              <svg viewBox="0 0 64 64" width="22" height="22">
                <rect x="9" y="22" width="34" height="30" rx="6" fill="none" stroke="#fff" strokeWidth="5" />
                <path d="M9 31h34" stroke="#fff" strokeWidth="5" />
                <path d="M45 7c1.6 8.4 5 11.8 13.4 13.4C50 22 46.6 25.4 45 33.8 43.4 25.4 40 22 31.6 20.4 40 18.8 43.4 15.4 45 7Z"
                  fill="#fff" stroke="#7d5ef0" strokeWidth="4" strokeLinejoin="round" paintOrder="stroke" />
              </svg>
            </span>
            <span>Website Generator <em>UMKM</em></span>
          </Link>
          <div className="mkt-nav-tautan">
            <a href="#cara-kerja">Cara kerja</a>
            <a href="#alur">Alur</a>
            <Link href="/dashboard">Dasbor</Link>
          </div>
          <TombolMode />
          <Link href="/buat" className="mkt-nav-cta">Mulai</Link>
        </nav>
      </header>

      {/* ============================ HERO ============================ */}
      <section className="mkt-hero">
        <div className="mkt-aurora" aria-hidden="true">
          <span className="mkt-noda mkt-noda-1" />
          <span className="mkt-noda mkt-noda-2" />
          <span className="mkt-noda mkt-noda-3" />
        </div>
        <div className="mkt-kisi" aria-hidden="true" />
        {/* Corak bercak ungu-putih. Menggantikan adegan WebGL (three.js) agar
            beranda jauh lebih ringan: tiap kelompok bercak adalah lapisan SVG
            sendiri yang hanya digeser pelan dengan transform (diproses GPU). */}
        <div className="mkt-bercak-wadah" aria-hidden="true">
          <svg className="mkt-bercak mkt-bercak-a" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice"><defs>
<radialGradient id="mktB1a" cx="35%" cy="30%" r="75%"><stop offset="0" stopColor="#f3edff"/><stop offset="1" stopColor="#d5c4ff"/></radialGradient>
<radialGradient id="mktB2a" cx="60%" cy="35%" r="75%"><stop offset="0" stopColor="#ffffff"/><stop offset="1" stopColor="#e6dcff"/></radialGradient>
</defs><path d="M297,190 L282,207 L270,222 L262,237 L257,252 L253,269 L246,286 L235,301 L221,313 L205,322 L187,330 L169,337 L150,344 L129,350 L107,352 L84,348 L65,337 L50,320 L41,299 L35,279 L29,260 L22,243 L13,227 L1,210 L-9,190 L-14,168 L-11,147 L-1,128 L16,113 L35,102 L53,93 L70,86 L85,77 L99,67 L115,59 L132,53 L150,50 L168,51 L186,54 L205,57 L226,59 L248,62 L273,67 L295,78 L313,96 L322,119 L321,144 L312,169Z" fill="url(#mktB1a)"/><path d="M252,168 L252,177 L250,187 L245,196 L240,204 L235,212 L229,219 L222,226 L214,232 L206,236 L196,238 L186,238 L177,237 L168,236 L159,236 L149,235 L139,234 L128,231 L120,225 L113,216 L110,206 L111,195 L113,185 L116,176 L118,168 L118,160 L118,152 L117,143 L118,133 L120,124 L125,115 L131,108 L139,101 L147,95 L156,89 L166,85 L177,83 L188,84 L198,89 L206,97 L212,107 L216,117 L219,125 L223,132 L229,138 L235,143 L242,150 L248,158Z" fill="url(#mktB2a)" fillOpacity=".9"/><path d="M1378,790 L1371,810 L1356,827 L1339,839 L1323,850 L1311,860 L1303,873 L1297,890 L1290,911 L1279,932 L1263,951 L1243,964 L1220,970 L1196,970 L1173,965 L1151,956 L1131,944 L1113,929 L1100,910 L1094,887 L1094,863 L1101,839 L1109,820 L1117,804 L1119,790 L1115,776 L1106,759 L1096,738 L1089,714 L1090,690 L1099,669 L1115,653 L1135,642 L1156,636 L1178,633 L1199,630 L1220,629 L1241,631 L1261,636 L1280,645 L1296,659 L1309,674 L1320,690 L1332,704 L1345,718 L1359,733 L1371,750 L1378,769Z" fill="url(#mktB1a)"/><path d="M1321,768 L1318,777 L1314,785 L1310,793 L1306,802 L1302,810 L1298,818 L1292,826 L1284,832 L1275,835 L1265,834 L1256,832 L1247,830 L1239,829 L1231,828 L1221,829 L1211,830 L1200,828 L1190,824 L1182,817 L1176,808 L1173,798 L1171,788 L1171,778 L1170,768 L1171,758 L1174,748 L1178,739 L1186,732 L1194,727 L1203,724 L1211,721 L1218,717 L1224,712 L1230,706 L1238,699 L1247,693 L1257,690 L1268,691 L1277,695 L1285,701 L1292,708 L1299,716 L1305,723 L1311,730 L1317,738 L1321,748 L1323,758Z" fill="url(#mktB2a)" fillOpacity=".9"/><path d="M114,500 L114,510 L111,519 L105,527 L99,534 L93,541 L87,547 L82,554 L75,561 L68,567 L59,570 L49,571 L40,570 L31,568 L22,567 L13,565 L3,564 L-7,561 L-16,556 L-23,548 L-26,538 L-26,527 L-23,517 L-19,508 L-16,500 L-16,493 L-17,485 L-18,476 L-18,466 L-16,457 L-12,448 L-5,441 L3,436 L11,431 L20,427 L30,423 L40,421 L50,421 L60,424 L69,430 L75,439 L80,448 L83,457 L86,465 L91,471 L97,476 L104,483 L111,491Z" fill="url(#mktB1a)"/><path d="M88,490 L86,494 L84,498 L82,502 L80,505 L79,510 L77,514 L74,518 L71,521 L66,523 L62,523 L57,522 L53,521 L49,520 L45,519 L41,519 L36,517 L33,515 L30,512 L27,509 L25,505 L24,501 L22,498 L19,494 L17,490 L15,485 L14,479 L16,474 L19,470 L23,467 L28,465 L33,464 L37,463 L41,462 L45,460 L49,459 L53,458 L57,458 L61,459 L65,461 L68,463 L72,464 L76,466 L80,469 L84,471 L87,475 L89,480 L89,485Z" fill="url(#mktB2a)" fillOpacity=".9"/></svg>
          <svg className="mkt-bercak mkt-bercak-b" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice"><defs>
<radialGradient id="mktB1b" cx="35%" cy="30%" r="75%"><stop offset="0" stopColor="#f3edff"/><stop offset="1" stopColor="#d5c4ff"/></radialGradient>
<radialGradient id="mktB2b" cx="60%" cy="35%" r="75%"><stop offset="0" stopColor="#ffffff"/><stop offset="1" stopColor="#e6dcff"/></radialGradient>
</defs><path d="M1483,170 L1499,194 L1507,220 L1507,247 L1496,271 L1476,290 L1452,302 L1427,309 L1403,314 L1381,317 L1360,320 L1340,322 L1320,321 L1301,317 L1282,311 L1265,303 L1248,296 L1229,289 L1208,282 L1185,274 L1164,260 L1147,242 L1139,219 L1139,194 L1148,170 L1160,149 L1174,131 L1184,114 L1191,96 L1197,75 L1204,54 L1214,32 L1230,14 L1250,2 L1273,-4 L1297,-5 L1320,-3 L1342,1 L1364,7 L1384,16 L1402,28 L1416,45 L1426,64 L1432,84 L1436,103 L1442,120 L1452,135 L1466,151Z" fill="url(#mktB1b)"/><path d="M1429,145 L1429,156 L1427,166 L1423,176 L1418,185 L1413,194 L1407,202 L1400,211 L1393,220 L1384,228 L1373,234 L1362,236 L1350,235 L1339,229 L1329,221 L1322,212 L1316,203 L1311,195 L1306,189 L1300,184 L1293,178 L1286,172 L1279,164 L1274,155 L1269,145 L1266,134 L1264,122 L1264,110 L1267,98 L1273,86 L1282,78 L1294,72 L1306,70 L1319,71 L1331,74 L1341,76 L1350,78 L1358,78 L1368,78 L1377,78 L1387,80 L1397,84 L1405,90 L1412,97 L1417,106 L1422,115 L1425,125 L1428,135Z" fill="url(#mktB2b)" fillOpacity=".9"/><path d="M373,780 L367,798 L359,815 L350,830 L339,843 L328,855 L315,865 L303,875 L291,886 L279,897 L265,910 L249,921 L230,930 L210,934 L189,932 L170,924 L154,911 L141,896 L130,880 L120,864 L111,849 L102,833 L95,816 L90,798 L88,780 L90,762 L95,744 L102,727 L110,711 L120,696 L132,682 L145,670 L161,661 L178,655 L196,653 L213,654 L230,655 L246,656 L263,656 L282,655 L302,655 L323,659 L342,668 L359,681 L371,699 L377,719 L379,740 L377,761Z" fill="url(#mktB1b)"/><path d="M322,759 L317,767 L310,774 L304,779 L299,784 L296,790 L294,798 L292,807 L289,817 L283,826 L275,834 L266,838 L255,839 L245,837 L235,834 L226,829 L218,823 L211,816 L206,808 L202,800 L201,790 L201,782 L201,774 L201,766 L199,759 L196,751 L194,742 L192,733 L193,723 L197,715 L204,708 L213,704 L222,701 L230,699 L239,697 L247,695 L255,693 L264,691 L274,691 L283,692 L291,696 L299,702 L306,708 L312,715 L318,723 L322,731 L325,740 L325,750Z" fill="url(#mktB2b)" fillOpacity=".9"/><path d="M1496,480 L1497,491 L1498,503 L1496,516 L1492,527 L1486,538 L1477,547 L1465,552 L1452,553 L1440,552 L1428,547 L1418,542 L1410,538 L1403,536 L1395,536 L1386,538 L1376,539 L1364,540 L1352,538 L1341,533 L1331,525 L1324,516 L1318,505 L1315,493 L1314,480 L1317,468 L1323,457 L1331,447 L1340,440 L1350,434 L1359,429 L1368,425 L1375,420 L1383,414 L1391,408 L1400,403 L1410,400 L1421,399 L1431,402 L1440,408 L1448,414 L1455,421 L1462,428 L1468,435 L1475,442 L1482,450 L1487,459 L1492,469Z" fill="url(#mktB1b)"/><path d="M1457,468 L1456,472 L1455,476 L1454,480 L1453,484 L1452,489 L1450,494 L1448,499 L1445,504 L1441,507 L1436,510 L1430,510 L1424,509 L1419,508 L1414,506 L1409,504 L1405,502 L1400,500 L1395,497 L1392,493 L1389,489 L1387,483 L1386,478 L1387,473 L1388,468 L1389,463 L1391,459 L1393,455 L1395,451 L1398,448 L1401,445 L1405,442 L1408,439 L1411,436 L1415,433 L1419,429 L1424,425 L1430,423 L1437,422 L1443,423 L1448,427 L1452,432 L1455,438 L1456,443 L1457,449 L1458,454 L1458,459 L1457,464Z" fill="url(#mktB2b)" fillOpacity=".9"/></svg>
          <svg className="mkt-bercak mkt-bercak-titik" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice"><defs>
<radialGradient id="mktB1k" cx="35%" cy="30%" r="75%"><stop offset="0" stopColor="#f3edff"/><stop offset="1" stopColor="#d5c4ff"/></radialGradient>
<radialGradient id="mktB2k" cx="60%" cy="35%" r="75%"><stop offset="0" stopColor="#ffffff"/><stop offset="1" stopColor="#e6dcff"/></radialGradient>
</defs><path d="M361,90 L361,94 L360,98 L358,102 L356,105 L353,108 L351,111 L348,113 L344,115 L341,116 L337,117 L334,117 L330,118 L326,119 L322,120 L317,121 L312,120 L308,119 L305,115 L302,111 L301,106 L302,102 L303,97 L304,93 L305,90 L305,87 L306,84 L306,80 L307,77 L309,74 L310,70 L312,67 L315,63 L318,60 L321,57 L325,55 L330,55 L335,56 L339,58 L342,61 L345,65 L347,68 L349,71 L351,74 L354,76 L357,79 L359,82 L361,86Z" fill="#dccfff"/><path d="M576,110 L577,112 L577,115 L577,117 L575,119 L573,120 L571,121 L569,122 L567,123 L566,124 L564,125 L562,125 L560,126 L558,125 L556,125 L554,124 L552,124 L550,123 L548,122 L545,121 L543,120 L542,117 L542,115 L543,112 L545,110 L546,108 L548,107 L549,105 L549,104 L549,102 L550,100 L550,98 L552,96 L554,94 L556,94 L558,93 L560,93 L562,92 L565,92 L567,93 L569,94 L570,96 L571,99 L572,101 L572,103 L572,105 L573,107 L574,108Z" fill="#dccfff"/><path d="M904,90 L905,93 L905,97 L904,100 L902,103 L900,105 L897,107 L895,109 L892,110 L889,111 L885,110 L883,110 L880,108 L878,107 L876,106 L873,106 L871,106 L867,107 L864,106 L861,105 L858,103 L857,100 L857,96 L857,93 L858,90 L859,87 L859,84 L860,82 L861,79 L862,76 L864,74 L866,72 L869,71 L871,69 L874,68 L877,67 L880,67 L883,67 L886,67 L889,69 L891,72 L892,75 L893,77 L894,80 L895,81 L897,83 L899,85 L902,87Z" fill="#e9e0ff"/><path d="M1140,80 L1140,84 L1139,88 L1136,91 L1133,93 L1130,95 L1127,97 L1124,99 L1122,100 L1119,102 L1116,103 L1113,103 L1110,103 L1107,103 L1104,103 L1101,103 L1097,103 L1092,103 L1088,102 L1085,99 L1083,96 L1082,92 L1083,87 L1084,83 L1086,80 L1087,77 L1088,74 L1088,71 L1089,68 L1090,65 L1092,62 L1095,60 L1097,58 L1100,57 L1103,55 L1107,54 L1110,53 L1114,52 L1117,53 L1121,55 L1123,57 L1125,60 L1127,63 L1128,66 L1130,68 L1133,71 L1136,73 L1138,76Z" fill="#cfbcff"/><path d="M138,380 L138,382 L137,385 L137,387 L136,389 L135,391 L133,393 L131,395 L129,395 L126,396 L124,395 L122,395 L120,395 L118,395 L116,396 L113,396 L110,397 L108,396 L105,395 L103,393 L102,390 L101,388 L101,385 L101,383 L101,380 L102,378 L103,375 L105,374 L106,372 L108,371 L110,370 L111,368 L112,367 L114,365 L115,363 L117,361 L120,360 L123,360 L125,360 L128,362 L129,364 L131,366 L133,367 L134,369 L135,371 L137,373 L138,375 L138,378Z" fill="#cfbcff"/><path d="M1322,360 L1322,363 L1321,366 L1319,368 L1318,370 L1316,372 L1314,374 L1311,375 L1309,375 L1306,375 L1304,376 L1302,376 L1300,378 L1298,379 L1295,380 L1292,380 L1289,380 L1286,378 L1284,376 L1283,373 L1282,370 L1282,368 L1281,365 L1280,363 L1280,360 L1280,357 L1280,355 L1281,352 L1283,350 L1285,348 L1286,346 L1288,344 L1290,342 L1292,341 L1295,340 L1297,340 L1300,340 L1302,342 L1305,343 L1306,344 L1308,345 L1311,346 L1313,347 L1316,348 L1319,349 L1321,351 L1322,354 L1323,357Z" fill="#cfbcff"/><path d="M496,860 L498,864 L499,868 L499,872 L498,876 L495,879 L491,881 L486,881 L482,882 L479,882 L476,882 L473,882 L470,883 L467,883 L464,882 L461,881 L458,880 L456,879 L452,878 L449,876 L445,874 L442,872 L439,868 L439,864 L440,860 L442,856 L445,853 L448,851 L450,849 L452,846 L453,843 L455,840 L457,837 L460,835 L463,834 L467,834 L470,834 L473,835 L477,836 L480,836 L483,837 L486,839 L488,842 L490,845 L491,848 L491,851 L492,854 L494,857Z" fill="#cfbcff"/><path d="M714,830 L714,832 L713,834 L713,835 L712,837 L710,838 L709,839 L708,840 L706,841 L705,841 L703,842 L702,843 L700,844 L698,845 L696,845 L694,845 L692,844 L690,842 L689,841 L688,839 L688,837 L687,835 L687,834 L686,832 L686,830 L687,828 L687,827 L688,825 L689,824 L690,822 L691,821 L692,819 L693,818 L694,816 L696,816 L698,816 L700,816 L702,816 L703,817 L705,818 L707,818 L709,819 L710,820 L712,821 L713,822 L714,824 L714,826 L715,828Z" fill="#e9e0ff"/><path d="M985,870 L985,873 L984,877 L983,880 L981,882 L979,884 L975,885 L972,886 L969,885 L966,885 L964,886 L962,887 L960,889 L957,891 L954,892 L951,892 L948,891 L945,890 L943,887 L941,885 L940,882 L939,879 L938,876 L937,873 L938,870 L938,867 L940,865 L941,862 L942,860 L944,857 L945,855 L946,852 L948,850 L951,848 L954,847 L957,847 L960,848 L963,850 L965,852 L967,853 L969,854 L972,855 L975,855 L977,857 L980,858 L982,861 L984,864 L985,867Z" fill="#dccfff"/><path d="M341,560 L341,561 L340,563 L339,564 L338,565 L338,566 L337,567 L336,567 L335,568 L334,569 L333,569 L331,570 L330,570 L329,570 L327,570 L326,569 L325,569 L323,569 L322,568 L321,567 L320,566 L320,564 L320,563 L321,561 L321,560 L322,559 L322,558 L322,557 L322,556 L323,554 L323,553 L324,552 L325,551 L326,551 L327,550 L329,549 L330,549 L331,549 L333,549 L334,550 L335,551 L336,552 L337,553 L337,555 L338,556 L338,557 L339,558 L340,559Z" fill="#dccfff"/><path d="M1124,560 L1124,562 L1124,564 L1122,565 L1121,566 L1120,568 L1119,569 L1117,569 L1116,570 L1114,570 L1113,570 L1111,570 L1110,570 L1109,569 L1107,569 L1106,570 L1104,570 L1103,570 L1101,569 L1099,568 L1098,567 L1097,565 L1097,563 L1097,562 L1097,560 L1098,558 L1098,557 L1098,555 L1099,554 L1100,553 L1102,552 L1103,551 L1104,550 L1106,550 L1107,549 L1109,549 L1110,549 L1112,548 L1113,549 L1114,549 L1116,550 L1117,551 L1118,552 L1119,553 L1120,554 L1121,555 L1123,557 L1124,558Z" fill="#cfbcff"/></svg>
        </div>

        <div className="mkt-hero-isi">
          <p className="mkt-lencana mkt-naik" style={{ animationDelay: "60ms" }}>
            <span className="mkt-titik" />
            Tugas Akhir · Ayub Rantesalu · 220611226
          </p>

          <h1 className="mkt-h1">
            {JUDUL.map((k, i) => (
              <span key={i} className="mkt-kata">
                <span className="mkt-kata-isi" style={{ animationDelay: `${140 + i * 70}ms` }}>
                  {i >= 3 ? <em>{k}</em> : k}
                </span>
              </span>
            ))}
          </h1>

          <p className="mkt-sub mkt-naik" style={{ animationDelay: "640ms" }}>
            Isi formulir singkat tentang usahamu dengan bahasa sehari-hari. AI akan menyusun
            website profil dan katalog produk lengkap dengan tombol pesan WhatsApp dan lokasi
            usaha — tanpa perlu menulis kode atau mendesain sendiri.
          </p>

          <div className="mkt-aksi mkt-naik" style={{ animationDelay: "760ms" }}>
            <Link href="/buat" className="mkt-tombol mkt-magnet">
              <span>Mulai Buat Website</span>
              <Panah />
            </Link>
            <Link href="/dashboard" className="mkt-tombol mkt-tombol-hantu mkt-magnet">
              <span>Lihat Dasbor</span>
            </Link>
          </div>

          <dl className="mkt-angka mkt-naik" style={{ animationDelay: "880ms" }}>
            {[["10", "tema desain"], ["< 60", "detik per generasi"], ["3", "percobaan perbaikan otomatis"], ["100", "skor aksesibilitas Lighthouse"]]
              .map(([a, b]) => (
                <div key={b}>
                  <dt data-hitung={a}>{a}</dt>
                  <dd>{b}</dd>
                </div>
              ))}
          </dl>
        </div>

        <span className="mkt-gulir" aria-hidden="true" />
      </section>

      {/* ===================== MAKET 3D (ScrollTrigger) ===================== */}
      <section className="mkt-panggung-sec" aria-label="Contoh hasil website">
        <div className="mkt-panggung-wadah">
          <div className="mkt-peramban" data-g="panggung">
            <div className="mkt-peramban-bar">
              <i /><i /><i />
              <span className="mkt-peramban-url">localhost:3000/s/kopilentera</span>
            </div>
            <div className="mkt-maket">
              <div className="mkt-maket-nav" data-lapis="1">
                <i className="mkt-lapis-bingkai" aria-hidden="true"><b>header</b></i>
                <b>Kopi Lentera</b><span /><span /><span />
              </div>
              <div className="mkt-maket-hero">
                <div data-lapis="3">
                  <i className="mkt-lapis-bingkai" aria-hidden="true"><b>konten AI</b></i>
                  <small>Kopi Toraja di Makassar</small>
                  <strong>Gelas kopi, ruang tenang.</strong>
                  <p>Biji kopi pilihan dari petani Toraja, digiling setiap pagi.</p>
                  <span className="mkt-maket-tombol">Pesan via WhatsApp</span>
                </div>
                <div className="mkt-maket-foto" data-lapis="4"><i className="mkt-lapis-bingkai" aria-hidden="true"><b>gambar</b></i></div>
              </div>
              <div className="mkt-maket-produk">
                {[["Kopi Susu Gula Aren", "Rp18.000"], ["Americano", "Rp15.000"], ["Roti Bakar Cokelat", "Rp20.000"], ["Kopi Tubruk", "Rp12.000"]]
                  .map(([n, h], i) => (
                    <div key={n} data-lapis={String(2 + (i % 2) * 2)}>
                      <i className="mkt-lapis-bingkai" aria-hidden="true">{i === 0 && <b>katalog</b>}</i>
                      <span /><b>{n}</b><em>{h}</em>
                    </div>
                  ))}
              </div>
            </div>
          </div>

          {/* kartu-kartu melayang di sekitar maket */}
          <div className="mkt-apung mkt-apung-1" data-g="apung" data-kuat="70">
            <div className="mkt-apung-kartu" data-tilt="12">
              <small>Masukan pengguna</small>
              <b>Kopi Lentera</b>
              <span>Kuliner · Makassar</span>
            </div>
          </div>
          <div className="mkt-apung mkt-apung-2" data-g="apung" data-kuat="110">
            <div className="mkt-apung-kartu" data-tilt="12">
              <small>Validasi skema</small>
              <b className="mkt-ok">✓ Lolos</b>
              <span>percobaan ke-2 dari 3</span>
            </div>
          </div>
          <div className="mkt-apung mkt-apung-3" data-g="apung" data-kuat="50">
            <div className="mkt-apung-kartu" data-tilt="12">
              <small>Tema</small>
              <div className="mkt-apung-swatch">
                {THEME_IDS.slice(0, 6).map((id) => <i key={id} style={{ background: THEMES[id].c.accent }} />)}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ======================= PITA NAMA TEMA ======================= */}
      <div className="mkt-pita" aria-hidden="true">
        <div className="mkt-pita-jalur">
          {[0, 1].map((n) => (
            <div className="mkt-pita-set" key={n}>
              {THEME_IDS.map((id) => (
                <span key={id}>
                  <i style={{ background: THEMES[id].c.accent }} />
                  {THEMES[id].nama}
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* =================== CINCIN 3D SEPULUH TEMA =================== */}
      <section className="mkt-sec mkt-sec-tema" id="tema">
        <header className="mkt-kepala mkt-kepala-tengah mkt-rv">
          <p className="mkt-mata">Sepuluh tema</p>
          <h2>Satu konten,<br /><em>sepuluh wajah berbeda.</em></h2>
          <p className="mkt-kepala-lead">
            Setiap kartu di bawah memakai warna, huruf, dan sudut dari tema aslinya.
            Ganti tema kapan saja tanpa membangkitkan ulang konten.
          </p>
        </header>
        <TemaCincin />
      </section>

      {/* ============================ BENTO ============================ */}
      <section className="mkt-sec" id="cara-kerja">
        <header className="mkt-kepala mkt-rv">
          <p className="mkt-mata">Cara kerjanya</p>
          <h2>Bukan penyunting halaman.<br /><em>Sebuah mesin yang menyusun.</em></h2>
        </header>

        <div className="mkt-bento">
          <article className="mkt-sel mkt-kotak-lebar" data-g="kartu">
            <div className="mkt-kotak" data-tilt="6">
              <span className="mkt-no">01</span>
              <h3>Enam pertanyaan, bukan enam jam</h3>
              <p>
                Nama usaha, bidang, produk unggulan, keunggulan, wilayah, nomor WhatsApp.
                Tidak ada istilah teknis. Sisanya dikerjakan sistem.
              </p>
              <div className="mkt-tiruan" aria-hidden="true">
                {["Nama usaha", "Bidang usaha", "Produk unggulan"].map((t, i) => (
                  <span key={t} style={{ animationDelay: `${i * 220}ms` }}>{t}</span>
                ))}
              </div>
              <span className="mkt-kilau" />
            </div>
          </article>

          <article className="mkt-sel" data-g="kartu">
            <div className="mkt-kotak" data-tilt="9">
              <span className="mkt-no">02</span>
              <h3>Keluaran terkendali</h3>
              <p>
                Model mengisi struktur data bervalidasi, bukan menulis HTML bebas.
                Keluaran yang melanggar skema ditolak dan diminta ulang otomatis.
              </p>
              <code className="mkt-kode" aria-hidden="true">
                <b>sections[3].type</b>
                <em>carousel_promo</em>
                <s>ditolak</s>
                <u>diperbaiki pada percobaan ke-2</u>
              </code>
              <span className="mkt-kilau" />
            </div>
          </article>

          <article className="mkt-sel" data-g="kartu">
            <div className="mkt-kotak" data-tilt="9">
              <span className="mkt-no">03</span>
              <h3>Sepuluh tema, sepuluh struktur</h3>
              <p>
                Bukan sekadar ganti warna. Bentuk hero, gaya kartu, susunan galeri —
                semuanya ikut berubah.
              </p>
              <div className="mkt-swatch" aria-hidden="true">
                {THEME_IDS.map((id) => (
                  <i key={id} style={{ background: THEMES[id].c.accent }} />
                ))}
              </div>
              <span className="mkt-kilau" />
            </div>
          </article>

          <article className="mkt-sel mkt-kotak-lebar" data-g="kartu">
            <div className="mkt-kotak" data-tilt="6">
              <span className="mkt-no">04</span>
              <h3>Lengkap untuk berjualan</h3>
              <p>
                Katalog produk, tombol pesan WhatsApp, lokasi usaha di Google Maps,
                metadata pencarian, dan foto yang otomatis diperkecil ke format WebP.
              </p>
              <div className="mkt-tanda" aria-hidden="true">
                {["Performa 96+", "Aksesibilitas 100", "SEO 100"].map((t) => (
                  <span key={t}>{t}</span>
                ))}
              </div>
              <p className="mkt-catatan">Diukur dengan Lighthouse pada website hasil generate.</p>
              <span className="mkt-kilau" />
            </div>
          </article>
        </div>
      </section>

      {/* ============================ ALUR ============================ */}
      <section className="mkt-sec mkt-sec-alur" id="alur">
        <div className="mkt-alur-grid">
          <header className="mkt-kepala mkt-alur-kepala mkt-rv">
            <p className="mkt-mata">Di balik layar</p>
            <h2>Enam langkah dari<br /><em>cerita ke website.</em></h2>
            <p className="mkt-kepala-lead">
              Setiap generasi melewati jalur yang sama, sehingga hasilnya konsisten
              dan dapat diperiksa ulang.
            </p>
          </header>

          <ol className="mkt-alur" data-g="alur">
            <span className="mkt-alur-garis" aria-hidden="true"><span className="mkt-alur-isi" /></span>
            {ALUR.map(([j, t], i) => (
              <li key={j} className="mkt-langkah">
                <span className="mkt-langkah-no">{String(i + 1).padStart(2, "0")}</span>
                <div className="mkt-langkah-kartu" data-tilt="5">
                  <h3>{j}</h3>
                  <p>{t}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ============================ PENUTUP ============================ */}
      <section className="mkt-sec mkt-tutup">
        <div className="mkt-tutup-panel" data-g="kartu">
          <span className="mkt-cincin mkt-cincin-1" aria-hidden="true" />
          <span className="mkt-cincin mkt-cincin-2" aria-hidden="true" />
          <p className="mkt-mata">Siap mencoba?</p>
          <h2>Satu deskripsi usaha.<br /><em>Satu website.</em></h2>
          <Link href="/buat" className="mkt-tombol mkt-magnet" style={{ marginTop: 34 }}>
            <span>Mulai Sekarang</span>
            <Panah />
          </Link>
        </div>
      </section>

      <footer className="mkt-kaki">
        <span>Website Generator UMKM Berbasis AI</span>
        <span>Ayub Rantesalu · 220611226</span>
      </footer>
    </div>
  );
}
