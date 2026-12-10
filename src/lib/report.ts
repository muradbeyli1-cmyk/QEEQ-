/* Hesabat mətnləri: avtomatik neyro-psixoloji texniki izahat (Azərbaycan dili) */
import { BANDS, STATE_MAP, type AnalysisResult, type BandKey, type StateKey } from "./eeg";

export const CENTER = {
  name: "İKİNCİ NƏFƏS PSİXOLOGİYA MƏRKƏZİ",
  subtitle: "QEEG (Kəmiyyət Elektroensefaloqrafiyası) Neyro-Analiz Hesabatı",
  address: "Bakı ş., Azərbaycan Respublikası",
  legal:
    "Bu hesabat QEEG beyin xəritələnməsi nəticələrinin texniki və psixoloji qiymətləndirilməsidir, tibbi diaqnoz əvəzi kimi istifadə edilmir.",
};

export interface PatientInfo {
  firstName: string;
  lastName: string;
  age: number;
  gender: string;
  examDate: string;
  complaint: string;
  psychologist: string;
}

function verdict(z: number): string {
  const az = Math.abs(z);
  if (az < 1) return "norma daxilində";
  if (az < 1.5) return "normaya meylli kənarlaşma";
  if (az < 2.5) return "orta dərəcəli kənarlaşma";
  if (az < 3.5) return "yüksək dərəcəli kənarlaşma";
  if (az < 5) return "əhəmiyyətli kənarlaşma";
  if (z < 0) return "ifadəli çatışmazlıq";
  return "ifadəli artım (normadan kənar)";
}

const BAND_TEXT: Record<BandKey, { role: string; low: string; high: string }> = {
  delta: {
    role: "Delta (0.5–4 Hz) — dərin yuxu və bədənin bərpa mərhələsinin əsas ritmidir; oyanmış sağlam insanda qabardılmış olması dərin yorğunluq, yavaşlama və emosional boğulma əlaməti kimi qiymətləndirilir.",
    low: "Delta gücünün azalması yuxu strukturunun pozulması, dərin bərpa mərhələsinin çatışmazlığı və davamlı gərginliklə əlaqələndirilir.",
    high: "Delta artımı sağlamlıq halında normal olsa da, oyanmış vəziyyətdə qabarıq şəkildə yüksəlməsi yorğunluq, konsentrasiyanın yavaşlaması və emosional yüklənmə ilə müşahidə olunur.",
  },
  theta: {
    role: "Teta (4–8 Hz) — yaddaş konsolidasiyası, daxili diqqət və emosional emal üçün vacibdir; frontal bölgədə artımı isə diqqət idarəetməsinin zəifləməsi ilə birbaşa əlaqəlidir.",
    low: "Teta gücü normadan aşağı olduqda gərginlik, həssaslıq və daxili istirahətə qalmaqda çətinlik müşahidə edilir.",
    high: "Teta artımı — xüsusən frontal-orta nahiyələrdə — diqqət çatışmazlığı, impulsiivlik və informasiyanın yavaş işlənməsinin əsas elektrofizioloji göstəricisidir.",
  },
  alpha: {
    role: "Alfa (8–13 Hz) — rahat oyanıqlığın, sakitləşmə və öyrənməyə hazırlığın ritmidir; arxa (oksipital) bölgədə güclü olması normal fərdi fərqdir.",
    low: "Alfa supressiyası (basqın) — stress, narahatlıq, davamlı diqqət gərginliyi və istirahət edə bilməməklə əlaqələndirilir.",
    high: "Alfa artımı isə yuxululuq, geri çəkilmə, motivasiyanın azalması və bəzi hallarda depressiv meylliliklə müşahidə olunur.",
  },
  beta: {
    role: "Beta (13–30 Hz) — aktiv düşünmə, problem həll etmə və motor nəzarətin tezliyidir; frontal artım gərginlik, arka artım isə motor gərginliyi göstərir.",
    low: "Beta gücünün azalması motivasiya itkisi, yavaş reaksiya, yorğunluq və diqqətin yayındırılması ilə əlaqəlidir.",
    high: "Beta artımı — xüsusən frontal-temporal nahiyələrdə — davamlı stress, təşviş, yuxusuzluq və əzələ gərginliyinin əsas markeridir.",
  },
  gamma: {
    role: "Qamma (30–45 Hz) — yüksək səviyyəli inteqrasiya, qavrayış birliyi və kritik düşünmənin tezliyidir.",
    low: "Qamma gücünün azalması informasiyanın inteqrasiyasında yavaşlama və qavrayış çevikliyinin zəifləməsi kimi qiymətləndirilir.",
    high: "Qamma artımı güclü kognitiv yüklənmə, həssaslıq və bəzi hallarda sensor həddlənmə ilə əlaqələndirilir.",
  },
};

/** Hər dalğa üçün pasientə uyğun avtomatik izahat */
export function bandExplanation(
  band: BandKey,
  z: number,
  state: StateKey,
  channel: string,
): { title: string; text: string } {
  const def = BAND_MAP_BAND(band);
  const t = BAND_TEXT[band];
  const direction = z >= 0 ? "yüksək" : "alçaq";
  const v = verdict(z);
  const stateNote =
    state === "normal"
      ? "Seçilmiş «Normal» nümunə ilə uyğunluq yüksək səviyyədədir."
      : state === "stress"
        ? "«Yüksək Təşviş / Stres» profilinə uyğun gərginlik patterni kimi qiymətləndirilir."
        : state === "adhd"
          ? "«Diqqət Əskikliyi / DEHB» profilində gözlənilən teta–beta disbalansı ilə uzlaşır."
          : "«Yuxulu / Yorğun» vəziyyətinin yuxuya keçid patterni ilə uzlaşır.";

  return {
    title: `${def.label} (${def.range}) — ${channel}`,
    text: `${t.role} ${channel} kanalında bu zolağın gücü ${direction} səviyyədədir (z = ${z.toFixed(2)}, ${v}). ${
      z >= 1.5 ? t.high : z <= -1.5 ? t.low : "Dəyər normativ interval daxilindədir və patoloji əlamət kimi qiymətləndirilmir."
    } ${stateNote}`,
  };
}

function BAND_MAP_BAND(key: BandKey) {
  return BANDS.find((b) => b.key === key)!;
}

/** Seansın ümumi neyro-psixoloji xülasəsi */
export function summaryText(a: AnalysisResult, patientAge: number): string {
  const st = STATE_MAP[a.state];
  const z = a.global.bands;
  const worst = [...BANDS].sort((x, y) => Math.abs(z[y.key].z) - Math.abs(z[x.key].z))[0];
  const tbr = a.global.tbr;
  const tbrNote =
    tbr > 4.5
      ? "Teta/Beta nisbəti normativ həddin (≈ 1.5–4.5) yuxarıdır və diqqət regulatoriyasının zəifləməsi ilə uzlaşır."
      : tbr < 1.2
        ? "Teta/Beta nisbəti alçaq tərəfdədir — həddən artıq qıcıqlanma və gərginlik göstəricisi kimi qiymətləndirilir."
        : "Teta/Beta nisbəti (≈ 1.5–4.5) fizioloji norma intervalındadır.";

  return `Xəstənin yaşı ${patientAge} olduğundan nəticələr yaşa uyğun normativ baza ilə müqayisə edilmişdir. Ümumi spektr analizi 19 kanallı 10-20 montajı üzərində aparılmış, 0.5–45 Hz bandpass və 50 Hz notch filtrindən sonra FFT əsasında Delta, Teta, Alfa, Beta və Qamma zolaqlarının mütləq və nisbi gücü hesablanmışdır. Ən çox kənarlaşma ${
    worst.label
  } zolağında qeydə alınmışdır (z = ${z[worst.key].z.toFixed(2)}). ${tbrNote} Alfa zolağı üzrə orta koherensiya ${a.global.meanCoherence.toFixed(
    2,
  )} təşkil edir ki, bu da nahiyələrarası funksional əlaqənin ${
    a.global.meanCoherence > 0.55 ? "kifayət qədər stabil" : "orta səviyyədə"
  } olduğunu göstərir. ${
    a.problems.length === 0
      ? "Aktiv problemli nahiyə aşkarlanmamışdır — bütün göstəricilər normativ interval daxilindədir."
      : `Toplam ${a.problems.length} problemli (kanal × dalğa) kənarlaşma aşkarlanmışdır; onların korreksiyası dinamikası seanslar boyu izlənilmişdir.`
  } Seans №${a.sessionNo} üçün generasiya edilmiş vəziyyət: «${st.label}» — ${st.summary}`;
}

/** Psixoloqun rəyi üçün təvsiyə şablonu */
export function recommendationText(a: AnalysisResult): string {
  const parts: string[] = [];
  const has = (b: BandKey) => a.problems.some((p) => p.band === b);
  if (has("theta") || a.global.tbr > 4.5)
    parts.push(
      "Diqqət və impulsi nəzarət üçün frontal aktivləşdirici (neurofeedback SMR/β protokolu) seansları tövsiyə olunur.",
    );
  if (has("beta") || a.global.bands.beta.z > 1.5)
    parts.push(
      "Yüksək beta fonu üçün yavaşlama, nəfəs regulasiyası (4-7-8) və gərginlik azaltma üsulları gündəlik 20 dəqiqəlik blok şəklində tətbiq edilsin.",
    );
  if (has("alpha") && a.global.bands.alpha.z < -1)
    parts.push("Alfa supressiyasını bərpa etmək məqsədilə gözü yumaraq istirahət və alfa meditasiya tapşırıqları əlavə edilsin.",
    );
  if (has("delta") || a.global.bands.delta.z > 1.5)
    parts.push("Yuxu sanitasiyası və günün birinci yarısında fizik aktivlik protokolu hazırlanmalıdır.");
  if (parts.length === 0)
    parts.push(
      "Aktiv korreksiya tələb olunmur: davamlı dəstəyedici seanslar, profilaktik izləmə və 3 aydan sonra təkrar QEEG müayinəsi tövsiyə olunur.",
    );
  return parts.join(" ");
}

/** Rəng kodlu problemli sahələr cədvəli (hesabat və interfeys üçün) */
export function problemRows(a: AnalysisResult) {
  return a.problems.slice(0, 14).map((p) => ({
    ...p,
    bandLabel: BAND_MAP_BAND(p.band).label,
    note:
      p.severity === "ağır"
        ? "Korreksiya prioriteti: yüksək"
        : p.severity === "orta"
          ? "Korreksiya prioriteti: orta"
          : "İzləmə: yüngül",
  }));
}
