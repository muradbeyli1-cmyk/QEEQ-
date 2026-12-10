import { Check, Terminal } from "lucide-react";

const STRUCTURE = `qeeq-analiz/
├── main.py                 # Əsas masaüstü interfeys (CustomTkinter)
├── database.py             # SQLite: pasientlər, seanslar, nəticələr
├── simulator.py            # 19 kanallı EEG simulyatoru (10-20 sistemi)
├── analyzer.py             # Filtr, FFT, Z-score, koherensiya, topomap
├── pdf_generator.py        # ReportLab — İkinci Nəfəs hesabat şablonu
├── requirements.txt
├── assets/
│   ├── fonts/
│   │   ├── DejaVuSans.ttf      # ə, ü, ö, ğ, ı, ç, ş dəstəyi
│   │   └── DejaVuSans-Bold.ttf
│   └── logo.png
├── data/
│   └── qeeq.db             # Lokal SQLite bazası
└── output/
    └── reports/            # İxrac olunan PDF hesabatlar`;

const REQUIREMENTS = `customtkinter==5.2.2
mne==1.9.0
numpy==2.1.3
scipy==1.14.1
matplotlib==3.9.2
pandas==2.2.3
reportlab==4.2.5
pyinstaller==6.11.1`;

const INSTALL = `# 1) Python 3.10+ quraşdırıldığını yoxlayın
py -3 --version

# 2) virtual mühit yaradın (Windows)
py -3 -m venv venv
venv\\Scripts\\activate

# 3) asılılıqları quraşdırın
pip install -r requirements.txt

# 4) tətbiqi işə salın
python main.py`;

const EXE = `# Tək fayllı Windows .exe (PyInstaller)
pyinstaller --noconfirm --onefile --windowed ^
  --name "QEEG_Analiz_Ikinci_Nefes" ^
  --collect-all mne ^
  --collect-all customtkinter ^
  --add-data "assets;assets" ^
  --icon "assets/logo.ico" ^
  main.py

# Nəticə: dist\\QEEG_Analiz_Ikinci_Nefes.exe`;

const MODULES = [
  ["database.py", "SQLite cədvəlləri: patients, sessions, analyses. Pasient qeydiyyatı, psixoloq adı, seans tarixçəsi və müqayisə funksiyaları."],
  ["simulator.py", "Normal, Təşviş/Stres, DEHB və Yuxulu vəziyyətlər üçün 19 kanallı realistik EEG generasiyası (alfa ritmi, teta/beta balansı, göz qırpma artefaktı, 50 Hz şum)."],
  ["analyzer.py", "0.5–45 Hz bandpass + 50 Hz notch, FFT (Hann), mütləq/nisbi güc, Z-score, Teta/Beta nisbəti, Welch koherensiya və topoqrafik xəritə interpolasiyası."],
  ["pdf_generator.py", "ReportLab ilə A4 hesabat: mərkəzin başlığı, anket, rəqəmsal cədvəl, 5 topomap, PSD, izahat, psixoloqun rəyi, imza/möhür yeri və hüquqi qeyd."],
  ["main.py", "Sol naviqasiya menyusu (Pasientlər, Yeni Analiz/Simulyator, Nəticələr və Xəritələr, Detallı PDF Hesabat), sağda iş sahəsi, qaranlıq/işıqlı tema."],
];

function Block({ title, code }: { title: string; code: string }) {
  return (
    <div className="overflow-hidden border border-ink">
      <div className="flex items-center gap-2 bg-ink px-3 py-1.5">
        <Terminal size={12} className="text-breath-lt" />
        <span className="micro text-paper">{title}</span>
      </div>
      <pre className="overflow-x-auto bg-ink-2 px-4 py-3 text-[12.5px] leading-relaxed text-[#CFE7E2]">
        <code>{code}</code>
      </pre>
    </div>
  );
}

export default function SetupPage() {
  return (
    <div className="space-y-8">
      <div className="max-w-3xl">
        <span className="micro">Masaüstü (Python) versiya · addım-addım</span>
        <h2 className="font-display text-3xl font-bold tracking-tight">Quraşdırma və Təlimat</h2>
        <p className="mt-2 text-[14px] leading-relaxed text-slate">
          Bu səhifə eyni sistemin Python 3.10 + CustomTkinter masaüstü versiyası üçün qovluq
          strukturunu, asılılıq siyahısını, quraşdırma əmrlərini və tək <span className="tnum">.exe</span>{" "}
          faylına çevirmək üçün PyInstaller əmrini əks etdirir.
        </p>
      </div>

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-4">
          <div>
            <span className="micro mb-1.5 block">1 · Qovluq strukturu</span>
            <pre className="overflow-x-auto border border-rule bg-sheet px-4 py-3 text-[12.5px] leading-relaxed">
              <code>{STRUCTURE}</code>
            </pre>
          </div>
          <div>
            <span className="micro mb-1.5 block">2 · requirements.txt</span>
            <Block title="requirements.txt" code={REQUIREMENTS} />
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <span className="micro mb-1.5 block">3 · Quraşdırma əmrləri</span>
            <Block title="Terminal · Windows" code={INSTALL} />
          </div>
          <div>
            <span className="micro mb-1.5 block">4 · Tək .exe faylı (PyInstaller)</span>
            <Block title="Terminal · Windows" code={EXE} />
          </div>
        </div>
      </section>

      <section>
        <span className="micro mb-2 block">Modulların məsuliyyəti</span>
        <div className="grid gap-px overflow-hidden border border-rule bg-rule md:grid-cols-2 xl:grid-cols-3">
          {MODULES.map(([name, desc]) => (
            <div key={name} className="bg-sheet p-4">
              <div className="flex items-center gap-2">
                <Check size={14} className="text-breath" />
                <span className="tnum text-[13px] font-bold">{name}</span>
              </div>
              <p className="mt-1.5 text-[12.5px] leading-relaxed text-slate">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="border-l-2 border-breath bg-sheet p-5">
        <span className="micro">Qeyd · Azərbaycan hərfləri</span>
        <p className="mt-1.5 text-[13.5px] leading-relaxed text-slate">
          ReportLab-da <span className="tnum">DejaVuSans.ttf</span> şrifti{" "}
          <span className="tnum">assets/fonts/</span> qovluğundan <span className="tnum">pdfmetrics.registerFont</span>{" "}
          ilə qeydiyyata alınır. Bu şəkil <b className="text-ink">ə, ü, ö, ğ, ı, ç, ş</b> hərflərini tam
          dəstəklədiyinə görə hesabat mətnində heç bir işarə itmir. Alternativ olaraq sistemin
          <span className="tnum"> C:\Windows\Fonts\arial.ttf</span> faylı da istifadə edilə bilər.
        </p>
      </section>

      <section className="border border-rule bg-sheet p-5">
        <span className="micro">Bu veb versiya ilə fərq</span>
        <ul className="mt-2 space-y-1.5 text-[13.5px] leading-relaxed text-slate">
          <li>• Simulyator, filtr, FFT, Z-score, koherensiya və topoqrafik xəritə alqoritmləri tam olaraq eynidir (TypeScript-də yenidən yazılıb).</li>
          <li>• SQLite əvəzinə lokal PostgreSQL (Drizzle ORM) istifadə olunur — eyni sxem: pasientlər və seanslar.</li>
          <li>• PDF ixracı brauzerin A4 çap motoru ilə aparılır: <b>PDF kimi yüklə</b> düyməsi → “Fayl kimi saxla (PDF)”.</li>
          <li>• <span className="tnum">.edf</span> və <span className="tnum">.csv</span> faylları brauzerdə birbaşa oxunur, serverə göndərilmir.</li>
        </ul>
      </section>
    </div>
  );
}
