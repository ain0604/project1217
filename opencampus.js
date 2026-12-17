const STORAGE_KEY = 'chuoh_oc_submissions_v1';

const VISIT_DATES = [
  '2026年12月19日(土)',
  '2027年01月23日(土)',
  '2027年01月31日(日)',
  '2027年02月07日(日)',
  '2027年02月13日(土)',
  '2027年02月20日(土)',
  '2027年02月27日(土)'
];

const VISIT_TIMES = [
  '10:00〜12:00（午前の部）',
  '14:00〜16:00（午後の部）'
];

const FIELDS_OF_INTEREST = [
  '建築（設計・製図・3D）',
  'IT（プログラミング・Web・AI）',
  '製造（ものづくり・機械設計・3D）'
];

const COURSE_QUERY_MAP = {
  kenchiku: '建築（設計・製図・3D）',
  it: 'IT（プログラミング・Web・AI）',
  monozukuri: '製造（ものづくり・機械設計・3D）'
};

const GRADES_OR_JOBS = [
  '中学生',
  '高校1年生',
  '高校2年生',
  '高校3年生',
  '予備校生',
  '短大生',
  '専門学校生',
  '大学(院)生',
  '社会人',
  '留学生・日本語学校生',
  'その他'
];

const PREFECTURES = [
  '北海道','青森県','岩手県','宮城県','秋田県','山形県','福島県',
  '茨城県','栃木県','群馬県','埼玉県','千葉県','東京都','神奈川県',
  '新潟県','富山県','石川県','福井県','山梨県','長野県','岐阜県',
  '静岡県','愛知県','三重県','滋賀県','京都府','大阪府','兵庫県',
  '奈良県','和歌山県','鳥取県','島根県','岡山県','広島県','山口県',
  '徳島県','香川県','愛媛県','高知県','福岡県','佐賀県','長崎県',
  '熊本県','大分県','宮崎県','鹿児島県','沖縄県','その他'
];

function populateSelect(selectEl, items, defaultVal = '') {
  if (!selectEl) return;
  items.forEach((item) => {
    const opt = document.createElement('option');
    opt.value = item;
    opt.textContent = item;
    if (item === defaultVal) opt.selected = true;
    selectEl.appendChild(opt);
  });
}

function populateInterests() {
  const groupEl = document.getElementById('interests-group');
  if (!groupEl) return;

  const params = new URLSearchParams(window.location.search);
  const preCourse = COURSE_QUERY_MAP[params.get('course') || ''] || null;
  const checkedList = preCourse
    ? [preCourse]
    : ['建築（設計・製図・3D）', 'IT（プログラミング・Web・AI）'];

  FIELDS_OF_INTEREST.forEach((field) => {
    const label = document.createElement('label');
    label.className = 'check-label';

    const input = document.createElement('input');
    input.type = 'checkbox';
    input.name = 'interests';
    input.value = field;
    if (checkedList.includes(field)) input.checked = true;

    const span = document.createElement('span');
    span.textContent = field;

    label.appendChild(input);
    label.appendChild(span);
    groupEl.appendChild(label);
  });
}

function readSubmissions() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveSubmission(record) {
  const list = readSubmissions();
  list.unshift(record);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
}

function renderCompleted(record) {
  const step1 = document.getElementById('step-1');
  const step2 = document.getElementById('step-2');
  const formSection = document.getElementById('form-section');
  const doneBox = document.getElementById('done-box');
  const doneTitle = document.getElementById('done-title');
  const doneTable = document.getElementById('done-table');

  if (step1) step1.classList.remove('active');
  if (step2) step2.classList.add('active');
  if (formSection) formSection.style.display = 'none';
  if (doneBox) doneBox.classList.add('is-visible');
  if (doneTitle) doneTitle.textContent = `送信が完了しました（受付番号：${record.id}）`;

  if (doneTable) {
    const rows = [
      ['受付日時', record.submittedAt],
      ['開催形式', record.format],
      ['参加希望日', record.visitDate],
      ['参加希望時間', record.visitTime],
      ['興味・関心分野', record.interests.join(' ／ ')],
      ['氏名', `${record.name}（${record.kana}）`],
      ['年齢・性別', `${record.age}歳 ／ ${record.gender}`],
      ['学年・職業', record.gradeJob],
      ['学校名', record.schoolName],
      ['電話番号', record.tel],
      ['メールアドレス', record.email],
      ['同伴者', record.companion],
      ['学校案内書送付', record.brochure],
      ['住所', record.address]
    ];

    doneTable.innerHTML = rows
      .map(([th, td]) => {
        const tr = document.createElement('tr');
        const thEl = document.createElement('th');
        const tdEl = document.createElement('td');
        thEl.textContent = th;
        tdEl.textContent = td;
        tr.appendChild(thEl);
        tr.appendChild(tdEl);
        return tr.outerHTML;
      })
      .join('');
  }
}

document.addEventListener('DOMContentLoaded', () => {
  populateSelect(document.getElementById('visitDate'), VISIT_DATES);
  populateSelect(document.getElementById('visitTime'), VISIT_TIMES);
  populateSelect(document.getElementById('gradeJob'), GRADES_OR_JOBS);
  populateSelect(document.getElementById('prefecture'), PREFECTURES, '大阪府');
  populateInterests();

  document.getElementById('zip-lookup-btn')?.addEventListener('click', async () => {
    const zipEl = document.getElementById('zip');
    const prefEl = document.getElementById('prefecture');
    const cityEl = document.getElementById('city');
    const streetEl = document.getElementById('street');
    const raw = (zipEl?.value || '').replace(/\D+/g, '');

    if (raw.length !== 7) {
      alert('7桁の郵便番号を入力してください。');
      return;
    }

    try {
      const res = await fetch(`https://zipcloud.ibsnet.co.jp/api/search?zipcode=${raw}`);
      const json = await res.json();
      if (json.results && json.results[0]) {
        const r = json.results[0];
        if (prefEl) prefEl.value = r.address1;
        if (cityEl) cityEl.value = r.address2;
        if (streetEl && !streetEl.value) streetEl.value = r.address3;
      } else {
        alert('該当する住所が見つかりませんでした。');
      }
    } catch {
      alert('住所検索に失敗しました。手入力してください。');
    }
  });

  const form = document.getElementById('oc-form');
  const errorBox = document.getElementById('error-box');
  const errorList = document.getElementById('error-list');

  form?.addEventListener('submit', (e) => {
    e.preventDefault();

    const visitDate = (document.getElementById('visitDate')?.value || '').trim();
    const visitTime = (document.getElementById('visitTime')?.value || '').trim();
    const interests = Array.from(document.querySelectorAll('input[name="interests"]:checked')).map((el) => el.value);
    const sei = (document.getElementById('sei')?.value || '').trim();
    const mei = (document.getElementById('mei')?.value || '').trim();
    const seiKana = (document.getElementById('seiKana')?.value || '').trim();
    const meiKana = (document.getElementById('meiKana')?.value || '').trim();
    const age = (document.getElementById('age')?.value || '').trim();
    const gender = document.querySelector('input[name="gender"]:checked')?.value || '';
    const gradeJob = (document.getElementById('gradeJob')?.value || '').trim();
    const schoolName = (document.getElementById('schoolName')?.value || '').trim();
    const tel1 = (document.getElementById('tel1')?.value || '').replace(/\D+/g, '');
    const tel2 = (document.getElementById('tel2')?.value || '').replace(/\D+/g, '');
    const tel3 = (document.getElementById('tel3')?.value || '').replace(/\D+/g, '');
    const email = (document.getElementById('email')?.value || '').trim();
    const companion = document.querySelector('input[name="companion"]:checked')?.value || '同伴者なし';
    const brochure = document.querySelector('input[name="brochure"]:checked')?.value || '希望する';
    const postalCode = (document.getElementById('zip')?.value || '').replace(/\D+/g, '');
    const prefecture = (document.getElementById('prefecture')?.value || '').trim();
    const city = (document.getElementById('city')?.value || '').trim();
    const street = (document.getElementById('street')?.value || '').trim();
    const building = (document.getElementById('building')?.value || '').trim();

    const errors = [];
    if (!visitDate) errors.push('参加希望日を選択してください。');
    if (!visitTime) errors.push('参加希望時間を選択してください。');
    if (interests.length === 0) errors.push('興味・関心のある分野を1つ以上選択してください（複数選択可）。');
    if (!sei || !mei) errors.push('氏名（姓・名）を入力してください。');
    if (!seiKana || !meiKana) errors.push('フリガナ（セイ・メイ）を入力してください。');
    const ageNum = Number(age);
    if (!age || !Number.isInteger(ageNum) || ageNum < 10 || ageNum > 99) {
      errors.push('年齢を正しく入力してください。');
    }
    if (!gender) errors.push('性別を選択してください。');
    if (!gradeJob) errors.push('学年・職業を選択してください。');
    if (!tel1 || !tel2 || !tel3) errors.push('電話番号を入力してください。');
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.push('有効なメールアドレスを入力してください。');
    }
    if (!/^\d{7}$/.test(postalCode)) {
      errors.push('郵便番号はハイフンなしの7桁数字で入力してください。');
    }
    if (!prefecture) errors.push('都道府県を選択してください。');
    if (!city || !street) errors.push('市区町村および丁目・番地を入力してください。');

    if (errors.length > 0) {
      if (errorList && errorBox) {
        errorList.innerHTML = errors.map((msg) => `<li>${msg}</li>`).join('');
        errorBox.style.display = 'block';
        errorBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
      return;
    }

    if (errorBox) errorBox.style.display = 'none';

    const randomHex = Math.floor(Math.random() * 0xffffff).toString(16).toUpperCase().padStart(6, '0');
    const now = new Date();
    const formattedDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;

    const record = {
      id: `OC-${randomHex}`,
      submittedAt: formattedDate,
      format: '来校',
      visitDate,
      visitTime,
      interests,
      name: `${sei} ${mei}`,
      kana: `${seiKana} ${meiKana}`,
      age: ageNum,
      gender,
      gradeJob,
      schoolName: schoolName || 'なし',
      tel: `${tel1}-${tel2}-${tel3}`,
      email,
      companion,
      brochure,
      address: `〒${postalCode.slice(0, 3)}-${postalCode.slice(3)} ${prefecture}${city}${street}${building ? ` ${building}` : ''}`
    };

    saveSubmission(record);
    renderCompleted(record);
  });

  document.getElementById('new-apply-btn')?.addEventListener('click', () => {
    window.location.href = window.location.pathname;
  });

  document.getElementById('download-json-btn')?.addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(readSubmissions(), null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'oc_submissions.json';
    a.click();
    URL.revokeObjectURL(url);
  });
});
