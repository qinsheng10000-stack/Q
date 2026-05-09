import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const DATA_DIR = path.resolve('data');
const DB_PATH = path.join(DATA_DIR, 'store.json');

const today = () => new Date().toISOString().slice(0, 10);
const now = () => new Date().toISOString();
const money = (value) => Number.parseFloat(Number(value || 0).toFixed(2));
const makeId = (prefix) => `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;

const defaultData = () => ({
  meta: {
    brand: '宠屿时光',
    createdAt: now(),
    updatedAt: now()
  },
  pets: [
    {
      id: 'pet_demo_mimi',
      name: '咪咪',
      species: '猫',
      breed: '英短',
      gender: '妹妹',
      birthday: '2022-06-01',
      ownerName: '王女士',
      ownerPhone: '13800000000',
      notes: '胆子小，洗澡时要轻声安抚。',
      balance: 180,
      createdAt: now(),
      updatedAt: now()
    },
    {
      id: 'pet_demo_duoduo',
      name: '多多',
      species: '狗',
      breed: '泰迪',
      gender: '弟弟',
      birthday: '2021-09-15',
      ownerName: '李先生',
      ownerPhone: '13900000000',
      notes: '常做造型，耳朵容易敏感。',
      balance: 320,
      createdAt: now(),
      updatedAt: now()
    }
  ],
  appointments: [
    {
      id: 'appt_demo_duoduo',
      petId: 'pet_demo_duoduo',
      petName: '多多',
      ownerName: '李先生',
      ownerPhone: '13900000000',
      service: '洗澡 + 修剪',
      date: today(),
      time: '15:00',
      status: '已预约',
      notes: '做圆脸造型。',
      createdAt: now(),
      updatedAt: now()
    }
  ],
  transactions: [
    {
      id: 'txn_demo_recharge',
      petId: 'pet_demo_mimi',
      petName: '咪咪',
      ownerName: '王女士',
      type: '充值',
      amount: 200,
      balanceAfter: 180,
      paymentMethod: '微信',
      description: '会员充值 200 元，赠送体验护理后消费 20 元。',
      date: today(),
      createdAt: now()
    }
  ],
  medicalRecords: [
    {
      id: 'med_demo_duoduo',
      petId: 'pet_demo_duoduo',
      petName: '多多',
      recordDate: today(),
      category: '皮肤观察',
      symptom: '耳缘轻微发红',
      treatment: '建议保持干燥，必要时去宠物医院检查。',
      nextReminder: '',
      createdAt: now(),
      updatedAt: now()
    }
  ],
  scienceContents: []
});

async function ensureDatabase() {
  await mkdir(DATA_DIR, { recursive: true });
  try {
    const raw = await readFile(DB_PATH, 'utf8');
    return JSON.parse(raw);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    const data = defaultData();
    await saveDatabase(data);
    return data;
  }
}

async function saveDatabase(data) {
  data.meta.updatedAt = now();
  await writeFile(DB_PATH, JSON.stringify(data, null, 2));
  return data;
}

function sortByDateTime(items, dateKey = 'date', timeKey = 'time') {
  return [...items].sort((a, b) => `${b[dateKey] || ''} ${b[timeKey] || ''}`.localeCompare(`${a[dateKey] || ''} ${a[timeKey] || ''}`));
}

function findPet(data, petId) {
  const pet = data.pets.find((item) => item.id === petId);
  if (!pet) throw new Error('没有找到对应宠物档案');
  return pet;
}

function petSnapshot(pet) {
  return {
    petId: pet.id,
    petName: pet.name,
    ownerName: pet.ownerName,
    ownerPhone: pet.ownerPhone
  };
}

export async function getDashboard() {
  const data = await ensureDatabase();
  const todayText = today();
  const todayAppointments = data.appointments.filter((item) => item.date === todayText && item.status !== '已取消');
  const todayIncome = data.transactions
    .filter((item) => item.date === todayText && item.amount > 0)
    .reduce((sum, item) => sum + Number(item.amount), 0);

  return {
    brand: data.meta.brand,
    stats: {
      pets: data.pets.length,
      members: data.pets.filter((item) => item.balance > 0).length,
      appointmentsToday: todayAppointments.length,
      incomeToday: money(todayIncome)
    },
    appointments: sortByDateTime(data.appointments).slice(0, 8),
    scienceContents: sortByDateTime(data.scienceContents, 'date', 'createdAt').slice(0, 5)
  };
}

export async function listPets() {
  const data = await ensureDatabase();
  return [...data.pets].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function createPet(payload) {
  const data = await ensureDatabase();
  if (!payload.name || !payload.ownerName || !payload.ownerPhone) {
    throw new Error('宠物姓名、主人姓名和电话必填');
  }
  const pet = {
    id: makeId('pet'),
    name: payload.name.trim(),
    species: payload.species || '狗',
    breed: payload.breed || '',
    gender: payload.gender || '',
    birthday: payload.birthday || '',
    ownerName: payload.ownerName.trim(),
    ownerPhone: payload.ownerPhone.trim(),
    notes: payload.notes || '',
    balance: money(payload.balance),
    createdAt: now(),
    updatedAt: now()
  };
  data.pets.push(pet);
  await saveDatabase(data);
  return pet;
}

export async function listAppointments() {
  const data = await ensureDatabase();
  return sortByDateTime(data.appointments);
}

export async function createAppointment(payload) {
  const data = await ensureDatabase();
  const pet = findPet(data, payload.petId);
  if (!payload.service || !payload.date || !payload.time) {
    throw new Error('服务项目、预约日期和时间必填');
  }
  const appointment = {
    id: makeId('appt'),
    ...petSnapshot(pet),
    service: payload.service.trim(),
    date: payload.date,
    time: payload.time,
    status: payload.status || '已预约',
    notes: payload.notes || '',
    createdAt: now(),
    updatedAt: now()
  };
  data.appointments.push(appointment);
  await saveDatabase(data);
  return appointment;
}

export async function updateAppointmentStatus(id, status) {
  const data = await ensureDatabase();
  const appointment = data.appointments.find((item) => item.id === id);
  if (!appointment) throw new Error('没有找到预约记录');
  appointment.status = status;
  appointment.updatedAt = now();
  await saveDatabase(data);
  return appointment;
}

export async function listTransactions() {
  const data = await ensureDatabase();
  return sortByDateTime(data.transactions, 'date', 'createdAt');
}

export async function createTransaction(payload) {
  const data = await ensureDatabase();
  const pet = findPet(data, payload.petId);
  const amount = money(payload.amount);
  if (!amount) throw new Error('金额不能为空');
  const signedAmount = payload.type === '消费' ? -Math.abs(amount) : Math.abs(amount);
  pet.balance = money(pet.balance + signedAmount);
  pet.updatedAt = now();
  const transaction = {
    id: makeId('txn'),
    ...petSnapshot(pet),
    type: payload.type || '消费',
    amount: signedAmount,
    balanceAfter: pet.balance,
    paymentMethod: payload.paymentMethod || '微信',
    description: payload.description || '',
    date: payload.date || today(),
    createdAt: now()
  };
  data.transactions.push(transaction);
  await saveDatabase(data);
  return transaction;
}

export async function listMedicalRecords() {
  const data = await ensureDatabase();
  return sortByDateTime(data.medicalRecords, 'recordDate', 'createdAt');
}

export async function createMedicalRecord(payload) {
  const data = await ensureDatabase();
  const pet = findPet(data, payload.petId);
  if (!payload.recordDate || !payload.category || !payload.symptom) {
    throw new Error('记录日期、类别和情况描述必填');
  }
  const record = {
    id: makeId('med'),
    petId: pet.id,
    petName: pet.name,
    recordDate: payload.recordDate,
    category: payload.category,
    symptom: payload.symptom,
    treatment: payload.treatment || '',
    nextReminder: payload.nextReminder || '',
    createdAt: now(),
    updatedAt: now()
  };
  data.medicalRecords.push(record);
  await saveDatabase(data);
  return record;
}

const scienceTemplates = [
  {
    title: '换季洗护小提醒',
    body: '春秋换季时，狗狗和猫咪容易掉毛增多。洗护前先梳通毛结，洗后一定吹干毛根，可以减少皮肤潮湿带来的不适。',
    tag: '洗护护理'
  },
  {
    title: '县城门店常见耳朵护理',
    body: '如果宠物频繁甩头、抓耳朵，可能是耳道不舒服。日常清洁只擦外耳廓，不建议把棉签伸进深处；情况严重请及时就医。',
    tag: '健康观察'
  },
  {
    title: '会员到店前的小准备',
    body: '预约洗澡前 2 小时尽量不要让宠物吃太饱。胆小的宠物可以带一件熟悉的小毯子，让它在店里更安心。',
    tag: '到店须知'
  },
  {
    title: '幼宠第一次洗澡',
    body: '幼宠首次洗澡建议选择安静时段，流程尽量短。完成疫苗并适应新家后再安排洗护，会更安全也更舒服。',
    tag: '新手养宠'
  }
];

export async function listScienceContents() {
  const data = await ensureDatabase();
  return sortByDateTime(data.scienceContents, 'date', 'createdAt');
}

export async function generateScienceContent(topic = '') {
  const data = await ensureDatabase();
  const template = scienceTemplates[Math.floor(Math.random() * scienceTemplates.length)];
  const content = {
    id: makeId('sci'),
    date: today(),
    topic: topic || template.tag,
    title: topic ? `${topic}｜今日宠物小知识` : template.title,
    body: topic
      ? `今天和大家聊聊“${topic}”。观察宠物状态要看精神、食欲、皮肤和排便四件事；如果连续异常，建议及时联系专业兽医。门店可以先做好基础记录，方便后续判断。`
      : template.body,
    channelTip: '可复制到朋友圈、微信群或门店小黑板，结尾加一句：需要预约洗护可联系宠屿时光。',
    createdAt: now()
  };
  data.scienceContents.unshift(content);
  await saveDatabase(data);
  return content;
}

export async function resetDatabaseForTest() {
  const data = defaultData();
  await mkdir(DATA_DIR, { recursive: true });
  await saveDatabase(data);
  return data;
}
