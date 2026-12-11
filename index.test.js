'use strict';

const {
  Weapon, Arm, Bow, Sword, Knife, Staff, LongBow, Axe, StormStaff,
  Player, Warrior, Archer, Mage, Dwarf, Crossbowman, Demiurge, play,
} = require('./index');

describe('оружие', () => {
  test('снижает прочность до нуля, считает урон и определяет поломку', () => {
    const weapon = new Weapon('Тест', 20, 100, 2);
    weapon.takeDamage(71);
    expect(weapon.getDamage()).toBe(10);
    weapon.takeDamage(100);
    expect(weapon.durability).toBe(0);
    expect(weapon.getDamage()).toBe(0);
    expect(weapon.isBroken()).toBe(true);
  });

  test('не портит бесконечную прочность и игнорирует некорректный урон', () => {
    const arm = new Arm();
    arm.takeDamage(20);
    arm.takeDamage(-1);
    arm.takeDamage(Number.NaN);
    expect(arm.durability).toBe(Infinity);
    expect(arm.isBroken()).toBe(false);
  });

  test('создаёт стандартные и улучшенные виды с нужными параметрами', () => {
    expect(new Bow()).toMatchObject({ name: 'Лук', attack: 10, durability: 200, range: 3 });
    expect(new Sword()).toMatchObject({ name: 'Меч', attack: 25, durability: 500, range: 1 });
    expect(new Knife()).toMatchObject({ attack: 5, durability: 300 });
    expect(new Staff()).toMatchObject({ attack: 8, range: 2 });
    expect(new LongBow()).toMatchObject({ name: 'Длинный лук', attack: 15, range: 4, durability: 200 });
    expect(new Axe()).toMatchObject({ name: 'Секира', attack: 27, durability: 800, range: 1 });
    expect(new StormStaff()).toMatchObject({ name: 'Посох Бури', attack: 10, range: 3, durability: 300 });
  });
});

describe('персонажи', () => {
  let random;
  let log;
  beforeEach(() => {
    random = jest.spyOn(Math, 'random').mockReturnValue(0);
    log = jest.spyOn(console, 'log').mockImplementation(() => {});
  });
  afterEach(() => { random.mockRestore(); log.mockRestore(); });

  test('создаёт базовые и улучшенные классы с характеристиками и оружием', () => {
    expect(new Player(4, 'Игрок')).toMatchObject({ life: 100, magic: 20, speed: 1, attack: 10, agility: 5, luck: 10, position: 4, name: 'Игрок' });
    expect(new Warrior(0, 'Воин')).toMatchObject({ life: 120, speed: 2, description: 'Воин', weapon: expect.any(Sword) });
    expect(new Archer(0, 'Лучник')).toMatchObject({ life: 80, magic: 35, attack: 5, agility: 10, weapon: expect.any(Bow) });
    expect(new Mage(0, 'Маг')).toMatchObject({ life: 70, magic: 100, weapon: expect.any(Staff) });
    expect(new Dwarf(0, 'Гном')).toMatchObject({ life: 130, attack: 15, luck: 20, weapon: expect.any(Axe) });
    expect(new Crossbowman(0, 'Арбалетчик')).toMatchObject({ life: 85, attack: 8, weapon: expect.any(LongBow) });
    expect(new Demiurge(0, 'Демиург')).toMatchObject({ life: 80, magic: 120, weapon: expect.any(StormStaff) });
    expect(new Player().position).toBe(0);
  });

  test('рассчитывает удачу и урон с учётом дистанции и дальности оружия', () => {
    const player = new Player(0, 'Игрок');
    expect(player.getLuck()).toBeCloseTo(0.1);
    expect(player.getDamage(1)).toBeCloseTo(1.1);
    expect(player.getDamage(2)).toBe(0);
    const archer = new Archer(0, 'Лучник');
    expect(archer.getDamage(4)).toBe(0);
    expect(archer.getDamage(2)).toBeCloseTo(1);
  });

  test('принимает урон, не опускает здоровье ниже нуля и определяет смерть', () => {
    const player = new Player(0, 'Игрок');
    player.takeDamage(200);
    expect(player.life).toBe(0);
    expect(player.isDead()).toBe(true);
    player.takeDamage(-10);
    expect(player.life).toBe(0);
  });

  test('двигается не быстрее своей скорости и выбирает живого соперника с меньшим здоровьем', () => {
    const player = new Warrior(5, 'Воин');
    player.moveLeft(5);
    expect(player.position).toBe(3);
    player.move(1);
    expect(player.position).toBe(4);
    player.move(-1);
    expect(player.position).toBe(3);
    const weak = new Player(7, 'Слабый'); weak.life = 30;
    const dead = new Player(1, 'Мёртвый'); dead.takeDamage(100);
    expect(player.chooseEnemy([player, weak, dead])).toBe(weak);
    expect(player.chooseEnemy([player])).toBeNull();
    player.moveToEnemy(weak);
    expect(player.position).toBe(5);
    player.moveToEnemy(null);
  });

  test('блокирует и уклоняется по порогам удачи', () => {
    const player = new Player(0, 'Игрок');
    random.mockReturnValue(0.99);
    expect(player.isAttackBlocked()).toBe(true);
    expect(player.dodged()).toBe(true);
    random.mockReturnValue(0);
    expect(player.isAttackBlocked()).toBe(false);
    expect(player.dodged()).toBe(false);
  });

  test('обрабатывает блок, уклонение и получение удара', () => {
    const player = new Player(0, 'Игрок');
    player.weapon = new Sword();
    random.mockReturnValue(0.99);
    player.takeAttack(10);
    expect(player.life).toBe(100);
    expect(player.weapon.durability).toBe(490);
    random.mockReturnValue(0);
    player.takeAttack(10);
    expect(player.life).toBe(90);
    expect(log).toHaveBeenCalled();
  });

  test('переключается на следующее оружие после поломки', () => {
    const warrior = new Warrior(0, 'Воин');
    warrior.weapon.durability = 0;
    warrior.checkWeapon();
    expect(warrior.weapon).toBeInstanceOf(Knife);
    warrior.weapon.durability = 0;
    warrior.checkWeapon();
    expect(warrior.weapon).toBeInstanceOf(Arm);
  });

  test('воин расходует ману при удаче ниже половины здоровья; маг тратит ману на защиту', () => {
    const warrior = new Warrior(0, 'Воин');
    warrior.life = 50;
    random.mockReturnValue(0.9);
    warrior.takeDamage(5);
    expect(warrior).toMatchObject({ life: 50, magic: 15 });
    const mage = new Mage(0, 'Маг');
    mage.takeDamage(50);
    expect(mage).toMatchObject({ life: 45, magic: 88 });
    mage.magic = 50;
    mage.takeDamage(10);
    expect(mage).toMatchObject({ life: 35, magic: 50 });
  });

  test('гном уменьшает каждый шестой удар, а демиург усиливает магический урон', () => {
    const dwarf = new Dwarf(0, 'Гном');
    random.mockReturnValue(0.4);
    for (let i = 0; i < 5; i += 1) dwarf.takeAttack(0);
    const before = dwarf.life;
    dwarf.takeAttack(10);
    expect(dwarf.life).toBe(before - 5);
    const demiurge = new Demiurge(0, 'Демиург');
    random.mockReturnValue(0.7);
    expect(demiurge.getDamage(1)).toBeGreaterThan(0);
    demiurge.magic = 0;
    expect(demiurge.getDamage(1)).toBeGreaterThan(0);
  });

  test('атакует в пределах дальности, отскакивает при совпадении позиций и пропускает недоступную цель', () => {
    const warrior = new Warrior(0, 'Воин');
    const enemy = new Player(1, 'Цель');
    expect(warrior.tryAttack(enemy)).toBe(true);
    const adjacent = new Player(0, 'Рядом');
    expect(warrior.tryAttack(adjacent)).toBe(true);
    expect(adjacent.position).toBe(1);
    expect(warrior.tryAttack(new Player(20, 'Далеко'))).toBe(false);
    enemy.takeDamage(100);
    expect(warrior.tryAttack(enemy)).toBe(false);
  });

  test('делает ход и play возвращает победителя или null при ничьей/лимите', () => {
    const warrior = new Warrior(0, 'Воин');
    const archer = new Archer(1, 'Лучник');
    warrior.turn([warrior, archer]);
    expect(warrior.tryAttack(archer)).toBe(true);
    const winner = new Player(0, 'Победитель');
    const loser = new Player(1, 'Проигравший'); loser.takeDamage(100);
    expect(play([winner, loser])).toBe(winner);
    expect(play([new Player(0, 'A'), new Player(10, 'B')], 0)).toBeNull();
    let invalidPlayersRejected = false;
    try { play([]); } catch (error) {
      invalidPlayersRejected = error instanceof Error && error.message.includes('непустым массивом');
    }
    expect(invalidPlayersRejected).toBe(true);
    expect(log).toHaveBeenCalled();
  });
});
