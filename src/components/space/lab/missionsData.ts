import type {PresetScenarioId} from '../solarPhysics';

export type MissionId =
  | 'mission-01'
  | 'mission-02'
  | 'mission-03'
  | 'mission-04'
  | 'mission-05'
  | 'mission-06';

export interface MissionStep {
  id: string;
  title: string;
  shortActionHint: string;
  whatToDo: string;
  controlName: string;
  controlHintDesktop: string;
  controlHintMobile: string;
  whatToObserve: string;
  whyItMatters: string;
  conceptExplanation: string;
  confirmationLabel: string;
}

export interface MissionDefinition {
  id: MissionId;
  number: string;
  title: string;
  topic: string;
  estimatedTime: string;
  requiredPreset: PresetScenarioId;
  requiredPresetLabel: string;
  shortDescription: string;
  whatToInvestigate: string;
  whyInteresting: string;
  whatToDiscover: string;
  scientificConcept: string;
  steps: MissionStep[];
  conceptSummary: string[];
  scientificCaveat: string;
  completionTakeaway: string;
}

export interface SolarReferenceRow {
  id: string;
  name: string;
  realDistanceAu: number;
  realPeriodLabel: string;
  realOrbitalSpeedKmS: number;
}

/**
 * Data astronomi nyata (tanpa kompresi jarak) sebagai pembanding di Misi 02.
 */
export const REAL_SOLAR_REFERENCE: ReadonlyArray<SolarReferenceRow> = [
  {id: 'mercury', name: 'Merkurius', realDistanceAu: 0.39, realPeriodLabel: '88 hari', realOrbitalSpeedKmS: 47.4},
  {id: 'venus', name: 'Venus', realDistanceAu: 0.72, realPeriodLabel: '224,7 hari', realOrbitalSpeedKmS: 35.0},
  {id: 'earth', name: 'Bumi', realDistanceAu: 1.0, realPeriodLabel: '365,25 hari (1 thn)', realOrbitalSpeedKmS: 29.8},
  {id: 'mars', name: 'Mars', realDistanceAu: 1.52, realPeriodLabel: '687 hari (1,88 thn)', realOrbitalSpeedKmS: 24.1},
  {id: 'jupiter', name: 'Jupiter', realDistanceAu: 5.2, realPeriodLabel: '11,86 tahun', realOrbitalSpeedKmS: 13.1},
  {id: 'saturn', name: 'Saturnus', realDistanceAu: 9.58, realPeriodLabel: '29,45 tahun', realOrbitalSpeedKmS: 9.7},
  {id: 'uranus', name: 'Uranus', realDistanceAu: 19.2, realPeriodLabel: '84,0 tahun', realOrbitalSpeedKmS: 6.8},
  {id: 'neptune', name: 'Neptunus', realDistanceAu: 30.1, realPeriodLabel: '164,8 tahun', realOrbitalSpeedKmS: 5.4},
] as const;

export const ASTRONOMY_MISSIONS: ReadonlyArray<MissionDefinition> = [
  {
    id: 'mission-01',
    number: '01',
    title: 'Gravitasi & Kelembaman',
    topic: 'Gaya Tarik Gravitasi & Gerak Lurus',
    estimatedTime: '4–6 mnt',
    requiredPreset: 'solar',
    requiredPresetLabel: 'Tata Surya',
    shortDescription:
      'Uji apa yang terjadi pada lintasan planet saat gravitasi dimatikan (0×) dan diperkuat (2×).',
    whatToInvestigate:
      'Bagaimana gerak planet berubah saat gaya gravitasi Matahari diubah dari normal (1×), nol (0×), hingga dua kali lipat (2×)?',
    whyInteresting:
      'Banyak orang mengira planet akan langsung berhenti jika gravitasi hilang. Padahal di ruang angkasa tanpa gesekan udara, hasilnya jauh lebih mengejutkan!',
    whatToDiscover:
      'Orbit melingkar muncul karena dua hal bekerja bersama: gerak maju planet itu sendiri dan tarikan gravitasi yang membelokkan jalurnya.',
    scientificConcept:
      'Gravitasi adalah gaya tarik yang membelokkan gerak planet ke arah bintang, sedangkan kelembaman adalah sifat benda yang membuatnya terus bergerak lurus jika tidak ada gaya yang menariknya.',
    steps: [
      {
        id: 'm1-s1',
        title: 'Amati Orbit Normal (Gravitasi 1,00×)',
        shortActionHint: 'Pastikan simulasi berjalan di Gravitasi 1,00×',
        whatToDo:
          'Pastikan simulasi sedang berjalan (Putar) dengan pengaturan Gravitasi di 1,00× G. Amati bagaimana Bumi dan planet lain bergerak mengelilingi Matahari, lalu catat pembacaan awal.',
        controlName: 'Tombol Putar & Penggeser Gravitasi (G)',
        controlHintDesktop:
          'Bilah Atas → pastikan tombol Putar aktif & penggeser Gravitasi di 1,00× G',
        controlHintMobile:
          'Bilah Atas → ketuk Putar · Menu (kiri atas) → Kontrol Simulasi → Gravitasi 1,00×',
        whatToObserve:
          'Planet-planet terus berputar mengelilingi Matahari pada lintasan yang stabil dan melengkung.',
        whyItMatters:
          'Ini kondisi pembanding sebelum kita mengubah kekuatan gravitasi.',
        conceptExplanation:
          'Orbit yang stabil terjadi karena kecepatan gerak maju planet seimbang dengan tarikan gravitasi Matahari ke arah dalam.',
        confirmationLabel: 'Saya Sudah Mencoba',
      },
      {
        id: 'm1-s2',
        title: 'Matikan Gravitasi (0,00× G)',
        shortActionHint: 'Geser Gravitasi ke 0,00× dan lihat arah planet',
        whatToDo:
          'Turunkan penggeser Gravitasi (G) sampai 0,00×. Aktifkan Jejak Orbit jika ingin melihat lintasannya lebih jelas, lalu amati gerak planet selama beberapa detik dan catat datanya.',
        controlName: 'Penggeser Gravitasi (G) & Jejak Orbit',
        controlHintDesktop:
          'Bilah Atas → geser Gravitasi ke 0,00× G · Tampilan (kiri bawah) → Jalur Trail: Aktif',
        controlHintMobile:
          'Menu (kiri atas) → Kontrol Simulasi → geser Gravitasi ke 0,00× (Perkecil panduan agar 3D terlihat)',
        whatToObserve:
          'Planet tidak berhenti di tempat! Setiap planet meluncur keluar dalam garis lurus meninggalkan Matahari.',
        whyItMatters:
          'Ini membuktikan bahwa gerak maju planet berasal dari kecepatannya sendiri, bukan "didorong" terus oleh gravitasi.',
        conceptExplanation:
          'Inilah hukum kelembaman (inersia): di ruang hampa tanpa gesekan, benda yang sedang bergerak akan terus bergerak lurus dengan kecepatan tetap sampai ada gaya yang membelokkannya.',
        confirmationLabel: 'Saya Sudah Mencoba',
      },
      {
        id: 'm1-s3',
        title: 'Kembalikan lalu Kuatkan Gravitasi (2,00× G)',
        shortActionHint: 'Reset Tata Surya lalu naikkan Gravitasi ke 2,00×',
        whatToDo:
          'Reset simulasi ke Tata Surya awal (gravitasi 1,00×), lalu naikkan penggeser Gravitasi menuju 2,00× G dan amati perubahan bentuk orbitnya.',
        controlName: 'Tombol Reset & Penggeser Gravitasi (G)',
        controlHintDesktop:
          'Bilah Atas → klik Reset → geser Gravitasi naik ke 2,00× G',
        controlHintMobile:
          'Menu → Reset Simulasi → Kontrol Simulasi → naikkan Gravitasi ke 2,00× G',
        whatToObserve:
          'Planet tertarik jauh lebih kuat ke arah Matahari sehingga lintasannya menjadi lebih rapat, lonjong, dan bergerak lebih cepat.',
        whyItMatters:
          'Terlihat langsung bahwa kekuatan gravitasi menentukan seberapa tajam lintasan planet dibelokkan.',
        conceptExplanation:
          'Saat gravitasi digandakan, tarikan ke arah pusat jauh lebih besar daripada tarikan semula, sehingga kecepatan awal planet tidak lagi cukup untuk menjaga orbit tetap lebar.',
        confirmationLabel: 'Saya Sudah Mencoba',
      },
    ],
    conceptSummary: [
      'Gravitasi bekerja seperti "tali tak terlihat" yang terus membelokkan arah gerak planet ke arah Matahari.',
      'Kelembaman membuat planet terus melaju; jika gravitasi menjadi 0×, planet langsung terbang lurus ke luar angkasa, bukan berhenti.',
      'Gravitasi yang lebih kuat (2×) menarik planet masuk ke lintasan yang lebih sempit, cepat, dan lonjong.',
    ],
    scientificCaveat:
      'Dalam simulator ini, ukuran planet dan jarak planet luar dipadatkan agar semuanya muat terlihat di layar, tetapi reaksi orbit terhadap perubahan nilai G tetap mengikuti hukum gravitasi Newton.',
    completionTakeaway:
      'Planet mengorbit bukan karena "mengambang diam", melainkan karena kelembaman membawanya melaju lurus sementara gravitasi terus membelokkannya menjadi lintasan melingkar.',
  },
  {
    id: 'mission-02',
    number: '02',
    title: 'Hukum Kepler Ketiga',
    topic: 'Jarak Orbit & Lama Satu Putaran',
    estimatedTime: '5–7 mnt',
    requiredPreset: 'solar',
    requiredPresetLabel: 'Tata Surya',
    shortDescription:
      'Bandingkan planet dekat dan planet jauh dari Matahari untuk melihat hubungan jarak, kecepatan, dan lama satu tahunnya.',
    whatToInvestigate:
      'Mengapa planet yang letaknya jauh dari Matahari membutuhkan waktu jauh lebih lama untuk menyelesaikan satu putaran orbit?',
    whyInteresting:
      'Satu tahun di Merkurius hanya 88 hari Bumi, sedangkan satu tahun di Neptunus mencapai 164,8 tahun Bumi. Ada dua penyebab utama di balik perbedaan besar ini.',
    whatToDiscover:
      'Planet yang jauh bukan hanya menempuh lintasan yang lebih panjang, tetapi juga melaju jauh lebih lambat.',
    scientificConcept:
      'Hukum Kepler Ketiga menyatakan bahwa makin besar jarak rata-rata planet dari bintangnya, makin lama periode orbitnya (waktu satu kali putaran penuh).',
    steps: [
      {
        id: 'm2-s1',
        title: 'Ukur Planet Bagian Dalam (Merkurius atau Bumi)',
        shortActionHint: 'Pilih Merkurius atau Bumi lalu catat jarak & kecepatannya',
        whatToDo:
          'Ketuk atau klik planet Merkurius atau Bumi di tampilan 3D (atau cari lewat kolom Pencarian), lihat datanya di panel bawah ini, lalu tekan tombol Catat.',
        controlName: 'Ketuk Objek 3D atau Kolom Pencarian',
        controlHintDesktop:
          'Klik Merkurius / Bumi di layar 3D (atau ketik namanya di kotak Cari planet atas)',
        controlHintMobile:
          'Perkecil panduan → ketuk Merkurius / Bumi di 3D (atau Menu → Cari planet)',
        whatToObserve:
          'Planet dalam berada dekat Matahari (~0,45–1,00 AU di simulasi) dengan kecepatan tinggi (~30–45 km/s) dan periode singkat.',
        whyItMatters:
          'Data ini menjadi patokan awal untuk dibandingkan dengan planet luar.',
        conceptExplanation:
          'Di dekat Matahari, tarikan gravitasi sangat kuat. Planet harus bergerak sangat cepat agar tidak tertarik jatuh ke Matahari.',
        confirmationLabel: 'Saya Sudah Mencoba',
      },
      {
        id: 'm2-s2',
        title: 'Bandingkan dengan Planet Luar & Data Nyata',
        shortActionHint: 'Pilih Jupiter/Saturnus/Neptunus lalu buka Tabel Data Nyata',
        whatToDo:
          'Zoom keluar, pilih Jupiter, Saturnus, atau Neptunus, lalu catat datanya. Setelah itu buka "Lihat Data Astronomi Nyata" di bawah untuk membandingkan skala simulasi dengan tata surya asli.',
        controlName: 'Zoom Keluar + Ketuk Planet Luar + Tombol Data Nyata',
        controlHintDesktop:
          'Scroll/Zoom keluar → klik Jupiter/Saturnus/Neptunus → klik "Lihat Data Astronomi Nyata"',
        controlHintMobile:
          'Cubit layar keluar (atau Menu → Cari "Jupiter"/"Neptunus") → tekan Catat di bawah',
        whatToObserve:
          'Planet luar bergerak jauh lebih lambat dan waktu satu putarannya jauh lebih lama. Perhatikan juga bahwa jarak AU di simulasi diperpendek dibanding jarak nyata di tabel pembanding.',
        whyItMatters:
          'Kita jadi mengerti alasan fisika Hukum Kepler sekaligus paham batasan skala visual pada simulator.',
        conceptExplanation:
          'Karena tarikan gravitasi Matahari melemah di tempat jauh, planet luar bergerak lambat di lintasan yang sangat panjang—sehingga periode orbitnya melonjak tajam.',
        confirmationLabel: 'Saya Sudah Mencoba',
      },
    ],
    conceptSummary: [
      'Planet yang makin jauh harus menempuh lintasan keliling yang lebih panjang sekaligus mendapat tarikan gravitasi yang lebih lemah.',
      'Gabungan jarak lebih jauh dan kecepatan lebih lambat membuat waktu satu kali orbit (periode) membesar drastis (Hukum Kepler Ketiga).',
      'Nilai jarak planet luar di layar simulasi sengaja dipadatkan (misalnya Neptunus ~5,62 AU simulasi vs 30,1 AU nyata) agar mudah diamati bersama planet dalam.',
    ],
    scientificCaveat:
      'Simulator ini memadatkan jarak planet luar (Jupiter hingga Neptunus) agar seluruh Tata Surya muat di satu tampilan 3D. Karena itu, angka jarak dan periode planet luar di simulasi merupakan model terkompresi; angka astronomi aslinya tersedia di tabel pembanding.',
    completionTakeaway:
      'Semakin jauh sebuah planet dari bintangnya, semakin lambat lajunya dan semakin panjang lintasannya—sehingga satu tahunnya terasa jauh lebih lama.',
  },
  {
    id: 'mission-03',
    number: '03',
    title: 'Mengubah Lintasan Orbit',
    topic: 'Kecepatan & Perubahan Kecepatan (Δv)',
    estimatedTime: '5–7 mnt',
    requiredPreset: 'solar',
    requiredPresetLabel: 'Tata Surya',
    shortDescription:
      'Gunakan alat Dorong (Δv) pada sebuah planet untuk melihat bagaimana perubahan kecepatan membentuk ulang lintasannya.',
    whatToInvestigate:
      'Bagaimana perubahan kecepatan dan arah gerak (Δv) memengaruhi bentuk orbit sebuah benda langit?',
    whyInteresting:
      'Cara inilah yang dipakai wahana antariksa untuk pindah orbit—atau ide dasar para ilmuwan saat memikirkan cara membelokkan asteroid yang berbahaya.',
    whatToDiscover:
      'Kecepatan bukan hanya soal "seberapa cepat", tetapi juga "ke arah mana". Dorongan kecil saja bisa mengubah orbit lingkaran menjadi lonjong.',
    scientificConcept:
      'Kecepatan (velocity) adalah laju gerak beserta arahnya, sedangkan Δv ("delta-v") berarti besar dan arah perubahan kecepatan tersebut.',
    steps: [
      {
        id: 'm3-s1',
        title: 'Pilih Planet & Nyalakan Jejak Orbit',
        shortActionHint: 'Pilih Bumi/Mars dan aktifkan Jejak Orbit sebagai garis asal',
        whatToDo:
          'Pilih satu planet (misalnya Bumi atau Mars), lalu aktifkan Jejak Orbit (Trail) agar kamu bisa melihat lintasan aslinya sebelum didorong. Catat kecepatan awalnya.',
        controlName: 'Pilih Planet + Jejak Orbit (Trail)',
        controlHintDesktop:
          'Klik Bumi/Mars → Tampilan (kiri bawah) → aktifkan Jalur Trail',
        controlHintMobile:
          'Ketuk Bumi/Mars → Menu → Visualisasi & Grafik → aktifkan Jejak Orbit',
        whatToObserve:
          'Garis jejak menunjukkan lintasan semula planet yang relatif stabil dan beraturan.',
        whyItMatters:
          'Tanpa jejak awal, sulit melihat seberapa jauh orbit bergeser setelah diberi dorongan.',
        conceptExplanation:
          'Setiap titik pada orbit memiliki keseimbangan tertentu antara kecepatan gerak dan jarak dari Matahari.',
        confirmationLabel: 'Saya Sudah Mencoba',
      },
      {
        id: 'm3-s2',
        title: 'Beri Dorongan Kecepatan (Δv)',
        shortActionHint: 'Aktifkan Alat Dorong lalu tarik dari planet ke arah luar/depan',
        whatToDo:
          'Buka alat Dorong (Δv), pilih tenaga Rendah atau Sedang, lalu klik/sentuh planet target dan tarik ke salah satu arah untuk memberi dorongan kecepatan.',
        controlName: 'Alat Dorong (Δv)',
        controlHintDesktop:
          'Bilah Alat Bawah → klik Dorong → pilih kekuatan → klik & tarik dari planet',
        controlHintMobile:
          'Perkecil panduan → ketuk Alat Aksi (bawah) → pilih Dorong → sentuh & geser dari planet',
        whatToObserve:
          'Setelah dilepas, baca perubahan kecepatan pada kotak data di bawah dan perhatikan jejak baru mulai menyimpang dari orbit lama.',
        whyItMatters:
          'Terlihat langsung bahwa arah dan besar dorongan langsung mengubah bentuk lintasan planet.',
        conceptExplanation:
          'Menambah kecepatan ke arah depan membuat sisi seberang orbit melebar jadi lonjong; dorongan yang terlalu kuat bahkan bisa membuat planet lepas keluar dari Tata Surya.',
        confirmationLabel: 'Saya Sudah Mencoba',
      },
      {
        id: 'm3-s3',
        title: 'Amati Lintasan Baru Seiring Waktu',
        shortActionHint: 'Jalankan simulasi dan amati gerak cepat–lambat di orbit baru',
        whatToDo:
          'Biarkan planet melaju selama setengah putaran orbit (boleh percepat Kecepatan Waktu ke 5×–20×), lalu amati pergerakan planet pada lintasan barunya.',
        controlName: 'Penggeser Kecepatan Waktu',
        controlHintDesktop:
          'Bilah Atas → naikkan Kecepatan Waktu ke 5×–20× dan amati jejak orbit',
        controlHintMobile:
          'Menu (kiri atas) → Kontrol Simulasi → naikkan Kecepatan Simulasi ke 5×–20×',
        whatToObserve:
          'Jika orbit menjadi lonjong, planet bergerak lebih cepat saat dekat Matahari dan melambat saat menjauh.',
        whyItMatters:
          'Dorongan singkat hanya dilakukan sekali, tetapi efeknya mengubah bentuk seluruh orbit untuk seterusnya.',
        conceptExplanation:
          'Dalam mekanika orbit, titik tempat dorongan diberikan ikut menjadi bagian dari lintasan baru—dan efek akhirnya bergantung pada posisi serta arah dorongan.',
        confirmationLabel: 'Saya Sudah Mencoba',
      },
    ],
    conceptSummary: [
      'Kecepatan dalam fisika mencakup besar laju sekaligus arah geraknya.',
      'Memberikan Δv (perubahan kecepatan) seketika mengubah energi gerak benda sehingga orbitnya berubah bentuk menjadi lebih lonjong atau bahkan lepas.',
      'Arah dorongan sama pentingnya dengan besar tenaganya.',
    ],
    scientificCaveat:
      'Alat Dorong (Δv) adalah alat eksperimen impuls virtual. Simulator ini menampilkan hasil perubahan kecepatan dan lintasan yang langsung terjadi tanpa menggambar pratinjau jalur orbit masa depan sebelum Anda melepas tarikan.',
    completionTakeaway:
      'Mengubah kecepatan (Δv) sedikit saja dapat membentuk ulang lintasan orbit bergantung pada arah, kekuatan, dan posisi benda saat didorong.',
  },
  {
    id: 'mission-04',
    number: '04',
    title: 'Laboratorium Tabrakan Antariksa',
    topic: 'Momentum & Dua Jenis Tabrakan',
    estimatedTime: '5–8 mnt',
    requiredPreset: 'earth-mars-collision',
    requiredPresetLabel: 'Tabrakan Bumi vs Mars',
    shortDescription:
      'Bandingkan tabrakan yang menyatu (Merge) dengan tabrakan yang memantul (Bounce) pada skenario Bumi vs Mars.',
    whatToInvestigate:
      'Apa yang terjadi saat dua benda langit bertabrakan—kapan keduanya menyatu menjadi satu, dan bagaimana jika memantul?',
    whyInteresting:
      'Di awal sejarah Tata Surya, tabrakan antarplanet sering terjadi—termasuk tumbukan raksasa yang diyakini membentuk Bulan kita!',
    whatToDiscover:
      'Baik saat menyatu maupun memantul, total momentum gerak selalu terjaga, sedangkan energi tabrakannya berubah menjadi panas atau lentingan.',
    scientificConcept:
      'Momentum adalah "ukuran dorongan gerak benda" (massa dikali kecepatan). Dalam tabrakan, total momentum gabungan sebelum dan sesudah tumbukan tetap sama.',
    steps: [
      {
        id: 'm4-s1',
        title: 'Amati Tabrakan Mode Gabung (Merge)',
        shortActionHint: 'Jalankan skenario Tabrakan Bumi vs Mars pada mode Gabung',
        whatToDo:
          'Pastikan mode tabrakan berada pada Gabung (Merge — bawaan skenario), biarkan Bumi dan Mars bertabrakan, lalu catat hasil massa dan perkiraan energinya.',
        controlName: 'Skenario Tabrakan Bumi vs Mars (Mode Gabung)',
        controlHintDesktop:
          'Pastikan simulasi berjalan (Putar) dan amati tabrakan Bumi & Mars',
        controlHintMobile:
          'Perkecil panduan untuk melihat tabrakan, lalu buka lagi untuk mencatat hasil',
        whatToObserve:
          'Mars menyatu ke dalam Bumi, membentuk satu planet baru yang lebih berat, lebih panas, dan bergerak mengikuti gabungan arah gerak keduanya.',
        whyItMatters:
          'Ini contoh tumbukan tidak lenting di mana dua benda bergabung menjadi satu.',
        conceptExplanation:
          'Sebagian besar energi gerak relatif saat tumbukan berubah menjadi panas hebat dan kerusakan permukaan, sementara gabungan momentumnya menentukan arah gerak planet hasil penggabungan.',
        confirmationLabel: 'Saya Sudah Mencoba',
      },
      {
        id: 'm4-s2',
        title: 'Reset Skenario & Uji Mode Mental (Bounce)',
        shortActionHint: 'Tekan Reset Tabrakan di bawah lalu aktifkan Tabrak → Mental',
        whatToDo:
          'Tekan tombol "Reset Tabrakan" di bawah ini (dengan konfirmasi), lalu SEGERA buka alat Tabrak dan pilih mode Mental (Bounce) sebelum tabrakan terjadi.',
        controlName: 'Tombol Reset Tabrakan + Alat Tabrak → Mental',
        controlHintDesktop:
          'Tekan Reset Tabrakan di panel ini → Bilah Bawah: Tabrak → pilih Mental (Bounce)',
        controlHintMobile:
          'Tekan Reset Tabrakan di panel ini → Perkecil → Alat Aksi → Tabrak → pilih Mental',
        whatToObserve:
          'Kedua planet tetap terpisah setelah bertabrakan! Masing-masing memantul ke arah baru dengan bekas tumbukan dan kenaikan suhu.',
        whyItMatters:
          'Membandingkan Gabung dan Mental menunjukkan dua cara berbeda energi tabrakan disalurkan.',
        conceptExplanation:
          'Pada mode Mental, sebagian energi tabrakan tetap dipakai untuk memantulkan kedua benda menjauh (koefisien pantul disederhanakan), bukan menggabungkan massanya.',
        confirmationLabel: 'Saya Sudah Mencoba',
      },
    ],
    conceptSummary: [
      'Momentum (massa × kecepatan) selalu kekal dalam tabrakan dua benda langit, baik saat menyatu maupun memantul.',
      'Energi tumbukan dapat berubah menjadi panas ekstrem dan kerusakan permukaan, atau menjadi gerak pantul.',
      'Mode Gabung menyatukan kedua massa menjadi satu planet baru, sedangkan mode Mental melempar keduanya ke orbit baru.',
    ],
    scientificCaveat:
      'Angka energi tabrakan (Joule), persentase kerusakan (HP), dan pantulan (e = 0,8) pada simulator merupakan model edukatif yang disederhanakan—bukan simulasi fluida batuan cair skala penuh.',
    completionTakeaway:
      'Tabrakan antarplanet tetap menjaga total momentum sambil mengubah energi gerak menjadi panas, bekas tumbukan, penggabungan, atau pantulan orbit.',
  },
  {
    id: 'mission-05',
    number: '05',
    title: 'Menjelajahi Exoplanet',
    topic: 'Sistem Planet di Luar Tata Surya (TRAPPIST-1)',
    estimatedTime: '5–7 mnt',
    requiredPreset: 'trappist-1',
    requiredPresetLabel: 'TRAPPIST-1 (7 Planet)',
    shortDescription:
      'Jelajahi tujuh planet berbatu di sekitar bintang katai merah TRAPPIST-1 dan pahami faktor penentu kelayakhunian.',
    whatToInvestigate:
      'Bagaimana tujuh planet berbatu bisa mengorbit sangat dekat dengan bintangnya tanpa semuanya terbakar hangus?',
    whyInteresting:
      'Semua tujuh planet TRAPPIST-1 mengorbit jauh lebih dekat ke bintangnya daripada Merkurius ke Matahari—satu putarannya bahkan hanya beberapa hari!',
    whatToDiscover:
      'Bintang yang lebih kecil dan redup membuat zona hangat bergeser jauh ke dalam—namun jarak saja belum cukup menentukan apakah planet bisa dihuni.',
    scientificConcept:
      'Exoplanet adalah planet yang mengorbit bintang selain Matahari di luar Tata Surya kita.',
    steps: [
      {
        id: 'm5-s1',
        title: 'Amati Bintang Katai Merah & Planet Dalam (b, c)',
        shortActionHint: 'Pilih bintang TRAPPIST-1 dan planet b atau c untuk bandingkan suhu',
        whatToDo:
          'Klik bintang TRAPPIST-1 di tengah untuk melihat massa dan suhunya, lalu klik planet b atau c di dekatnya dan catat datanya.',
        controlName: 'Ketuk Bintang & Planet di Layar 3D (atau Pencarian)',
        controlHintDesktop:
          'Zoom ke tengah → klik bintang TRAPPIST-1 dan planet TRAPPIST-1b / 1c',
        controlHintMobile:
          'Perkecil panduan → cubit-zoom ke tengah → ketuk bintang TRAPPIST-1 & planet b/c',
        whatToObserve:
          'Massa bintang TRAPPIST-1 hanya sekitar 0,09 kali Matahari (~2.566 K)—jauh lebih dingin dan redup dari Matahari (~5.778 K), sehingga planet b–c mengorbit hanya dalam hitungan hari.',
        whyItMatters:
          'Bintang induk yang redup memancarkan panas jauh lebih sedikit daripada Matahari.',
        conceptExplanation:
          'Karena cahaya bintangnya redup, wilayah yang tidak terlalu panas dan tidak terlalu dingin berada sangat dekat dengan bintang tersebut.',
        confirmationLabel: 'Saya Sudah Mencoba',
      },
      {
        id: 'm5-s2',
        title: 'Bandingkan dengan Planet Luar (e, f, g, h)',
        shortActionHint: 'Pilih planet e, f, atau h dan catat perkiraan suhunya',
        whatToDo:
          'Pilih beberapa planet yang lebih luar seperti TRAPPIST-1e, 1f, atau 1h, lalu catat jarak dan perkiraan suhu modelnya untuk membandingkan planet panas dan dingin.',
        controlName: 'Ketuk Planet TRAPPIST-1e / 1f / 1h + Tombol Catat',
        controlHintDesktop:
          'Klik planet TRAPPIST-1e, 1f, dan 1h di layar 3D → tekan Catat di bawah',
        controlHintMobile:
          'Ketuk planet 1e / 1f / 1h (atau Menu → Cari) → tekan Catat di panel ini',
        whatToObserve:
          'Pergeseran jarak sepersekian ratus AU saja langsung mengubah perkiraan suhu keseimbangan planet dari panas menjadi sejuk atau membeku.',
        whyItMatters:
          'Menunjukkan bahwa jarak ke bintang memang berpengaruh, tetapi bukan satu-satunya penentu kelayakhunian.',
        conceptExplanation:
          'Apakah air cair bisa bertahan di sebuah exoplanet juga sangat bergantung pada terang bintang, tebal atmosfer dan efek rumah kaca, pantulan permukaan, massa planet, dan penguncian pasang surut (satu sisi selalu menghadap bintang).',
        confirmationLabel: 'Saya Sudah Mencoba',
      },
    ],
    conceptSummary: [
      'Exoplanet adalah planet di luar Tata Surya; sistem seperti TRAPPIST-1 menampung 7 planet seukuran Bumi sangat rapat di dekat bintang katai merah.',
      'Karena bintang katai merah jauh lebih dingin dan redup daripada Matahari, planet bisa berada sangat dekat tanpa langsung meleleh.',
      'Jarak saja tidak menjamin planet layak huni—faktor atmosfer, efek rumah kaca, pancaran bintang, dan massa planet juga sangat menentukan.',
    ],
    scientificCaveat:
      'Suhu dan status air yang tampil pada simulator dihitung dari rumus radiasi sederhana dan asumsi atmosfer standar. Data ini hanyalah estimasi model belajar, BUKAN bukti ilmiah apakah planet TRAPPIST-1 benar-benar dapat dihuni.',
    completionTakeaway:
      'Bintang redup menggeser zona hangat mendekat ke arah bintang, tetapi jarak orbit hanyalah satu dari banyak syarat kelayakhunian planet.',
  },
  {
    id: 'mission-06',
    number: '06',
    title: 'Sistem Bintang Ganda',
    topic: 'Dua Bintang & Planet Sirkumbinari (Kepler-16)',
    estimatedTime: '4–6 mnt',
    requiredPreset: 'kepler-16',
    requiredPresetLabel: 'Bintang Ganda Kepler-16',
    shortDescription:
      'Amati dua bintang yang saling mengorbit dan planet yang berputar mengelilingi kedua matahari tersebut sekaligus.',
    whatToInvestigate:
      'Bisakah sebuah planet mengorbit stabil di sekitar dua bintang sekaligus, dan bagaimana gerakan kedua bintangnya?',
    whyInteresting:
      'Banyak bintang di galaksi kita berpasangan! Jika tinggal di planet seperti Kepler-16 b, kamu akan melihat dua matahari terbit di langit.',
    whatToDiscover:
      'Bintang yang lebih besar tidak diam kaku di tengah—kedua bintang sama-sama bergerak mengelilingi titik pusat massa bersama, sementara planetnya mengorbit di luar pasangan bintang itu.',
    scientificConcept:
      'Sistem bintang ganda adalah dua bintang yang saling terikat gravitasi dan berputar mengelilingi titik keseimbangan massanya (disebut barycenter).',
    steps: [
      {
        id: 'm6-s1',
        title: 'Temukan Kedua Bintang & Amati Gerak Bersama',
        shortActionHint: 'Zoom ke pusat untuk melihat Kepler-16A dan Kepler-16B saling mengorbit',
        whatToDo:
          'Zoom mendekat ke pusat sistem Kepler-16. Klik bintang Kepler-16A (~0,69 massa Matahari) dan Kepler-16B (~0,20 massa Matahari) untuk mencatat gerak keduanya.',
        controlName: 'Zoom ke Pusat + Ketuk Kedua Bintang',
        controlHintDesktop:
          'Zoom masuk ke pusat → klik Kepler-16A dan Kepler-16B lalu catat datanya',
        controlHintMobile:
          'Perkecil panduan → cubit-zoom ke pusat → ketuk Kepler-16A dan Kepler-16B',
        whatToObserve:
          'Tidak ada bintang yang diam total! Keduanya menari berputar mengelilingi titik tengah bersama, di mana bintang yang lebih ringan (16B) menempuh lingkaran yang lebih lebar.',
        whyItMatters:
          'Di sistem bintang ganda, pusat gravitasi berasal dari gabungan kedua bintang yang terus bergerak.',
        conceptExplanation:
          'Barycenter (titik pusat massa bersama) berada di antara dua bintang—lebih dekat ke bintang yang lebih berat—sehingga keduanya sama-sama mengorbit titik tersebut.',
        confirmationLabel: 'Saya Sudah Mencoba',
      },
      {
        id: 'm6-s2',
        title: 'Amati Planet di Luar Kedua Bintang (Kepler-16 b)',
        shortActionHint: 'Zoom sedikit keluar dan pilih planet Kepler-16 b',
        whatToDo:
          'Zoom sedikit keluar untuk memilih planet Kepler-16 b (dan planet luar lainnya), catat datanya, lalu bandingkan orbitnya dengan Tata Surya kita yang hanya punya satu Matahari.',
        controlName: 'Zoom Keluar + Ketuk Kepler-16 b',
        controlHintDesktop:
          'Zoom keluar sedikit → klik Kepler-16 b → amati orbitnya mengelilingi dua bintang',
        controlHintMobile:
          'Cubit-zoom keluar → ketuk Kepler-16 b → tekan Catat di panduan',
        whatToObserve:
          'Di jarak yang cukup jauh di luar pasangan bintang, tarikan gabungan keduanya terasa seperti satu sumber gravitasi besar sehingga planet bisa mengorbit stabil.',
        whyItMatters:
          'Menunjukkan syarat agar planet bisa bertahan di sekitar bintang ganda.',
        conceptExplanation:
          'Planet yang mengorbit di luar pasangan bintang ganda disebut planet sirkumbinari ("sirkum" = mengelilingi, "binari" = dua bintang). Jika terlalu dekat ke dua bintang yang terus bergerak, orbit planet akan kacau.',
        confirmationLabel: 'Saya Sudah Mencoba',
      },
    ],
    conceptSummary: [
      'Dalam sistem bintang ganda, kedua bintang saling mengorbit titik pusat massa bersama (barycenter); bintang yang lebih berat pun ikut bergerak.',
      'Planet sirkumbinari mengorbit di luar kedua bintang sekaligus sehingga dipengaruhi gabungan gravitasi keduanya.',
      'Lingkungan orbit di sistem bintang ganda jauh lebih dinamis daripada sistem satu bintang karena tarikan gravitasi dan cahaya dari kedua bintang terus berubah posisi.',
    ],
    scientificCaveat:
      'Parameter Kepler-16A, Kepler-16B, dan Kepler-16 b mengikuti data penemuan nyata (~0,69 M☉, ~0,20 M☉, ~0,70 AU), sedangkan planet es kedua ("Kepler-16 Sirkum-II") adalah planet tambahan ilustratif untuk bahan perbandingan.',
    completionTakeaway:
      'Planet dapat mengorbit dua bintang sekaligus secara stabil selama lintasannya cukup jauh di luar tarian kedua bintang tersebut.',
  },
] as const;
