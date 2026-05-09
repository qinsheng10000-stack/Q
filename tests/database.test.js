import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createAppointment,
  createMedicalRecord,
  createPet,
  createTransaction,
  generateScienceContent,
  getDashboard,
  listAppointments,
  listMedicalRecords,
  listPets,
  listScienceContents,
  listTransactions,
  resetDatabaseForTest
} from '../src/database.js';

test('宠屿时光核心门店流程可写入本地数据库', async () => {
  await resetDatabaseForTest();

  const pet = await createPet({
    name: '豆包',
    species: '狗',
    breed: '比熊',
    ownerName: '陈女士',
    ownerPhone: '13700000000',
    balance: 100
  });
  assert.equal(pet.name, '豆包');

  const appointment = await createAppointment({
    petId: pet.id,
    service: '精致洗护',
    date: '2026-05-09',
    time: '10:30'
  });
  assert.equal(appointment.petName, '豆包');

  const recharge = await createTransaction({
    petId: pet.id,
    type: '充值',
    amount: 200,
    paymentMethod: '微信',
    description: '会员充值'
  });
  assert.equal(recharge.balanceAfter, 300);

  const consume = await createTransaction({
    petId: pet.id,
    type: '消费',
    amount: 68,
    paymentMethod: '会员余额',
    description: '洗澡'
  });
  assert.equal(consume.balanceAfter, 232);

  const medical = await createMedicalRecord({
    petId: pet.id,
    recordDate: '2026-05-09',
    category: '皮肤观察',
    symptom: '背部轻微泛红'
  });
  assert.equal(medical.petName, '豆包');

  const science = await generateScienceContent('换季掉毛');
  assert.match(science.title, /换季掉毛/);

  assert.ok((await listPets()).some((item) => item.id === pet.id));
  assert.ok((await listAppointments()).some((item) => item.id === appointment.id));
  assert.ok((await listTransactions()).length >= 3);
  assert.ok((await listMedicalRecords()).some((item) => item.id === medical.id));
  assert.ok((await listScienceContents()).some((item) => item.id === science.id));

  const dashboard = await getDashboard();
  assert.equal(dashboard.brand, '宠屿时光');
  assert.ok(dashboard.stats.pets >= 3);
});
