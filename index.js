'use strict';

class Weapon {
  constructor(name, attack, durability, range) {
    this.name = name;
    this.attack = attack;
    this.durability = durability;
    this.initDurability = durability;
    this.range = range;
  }

  takeDamage(damage) {
    if (!Number.isFinite(damage) || damage <= 0 || this.durability === Infinity) return;
    this.durability = Math.max(0, this.durability - damage);
  }

  getDamage() {
    if (this.isBroken()) return 0;
    return this.durability >= this.initDurability * 0.3 ? this.attack : this.attack / 2;
  }

  isBroken() { return this.durability === 0; }
}

class Arm extends Weapon { constructor() { super('Рука', 1, Infinity, 1); } }
class Bow extends Weapon { constructor() { super('Лук', 10, 200, 3); } }
class Sword extends Weapon { constructor() { super('Меч', 25, 500, 1); } }
class Knife extends Weapon { constructor() { super('Нож', 5, 300, 1); } }
class Staff extends Weapon { constructor() { super('Посох', 8, 300, 2); } }
class LongBow extends Bow { constructor() { super(); this.name = 'Длинный лук'; this.attack = 15; this.range = 4; } }
class Axe extends Sword { constructor() { super(); this.name = 'Секира'; this.attack = 27; this.durability = 800; this.initDurability = 800; } }
class StormStaff extends Staff { constructor() { super(); this.name = 'Посох Бури'; this.attack = 10; this.range = 3; } }

class Player {
  constructor(position, name) {
    this.life = 100;
    this.magic = 20;
    this.speed = 1;
    this.attack = 10;
    this.agility = 5;
    this.luck = 10;
    this.description = 'Игрок';
    this.weapon = new Arm();
    this.position = Number.isFinite(position) ? position : 0;
    this.name = name || 'Игрок';
  }

  getLuck() { return (Math.random() * 100 + this.luck) / 100; }
  getDamage(distance) {
    if (!(distance > 0) || distance > this.weapon.range) return 0;
    return (this.attack + this.weapon.getDamage()) * this.getLuck() / distance;
  }
  takeDamage(damage) { this.life = Math.max(0, this.life - Math.max(0, damage)); }
  isDead() { return this.life === 0; }
  moveLeft(distance) { this.position -= Math.min(Math.abs(distance), this.speed); }
  moveRight(distance) { this.position += Math.min(Math.abs(distance), this.speed); }
  move(distance) { if (distance < 0) this.moveLeft(distance); else this.moveRight(distance); }
  isAttackBlocked() { return this.getLuck() > (100 - this.luck) / 100; }
  dodged() { return this.getLuck() > (100 - this.agility - this.speed * 3) / 100; }
  takeAttack(damage) {
    if (this.isAttackBlocked()) {
      this.weapon.takeDamage(damage);
      console.log(`${this.name} блокирует удар оружием ${this.weapon.name}.`);
    } else if (this.dodged()) {
      console.log(`${this.name} уклоняется от удара.`);
    } else {
      this.takeDamage(damage);
      console.log(`${this.name} получает ${damage.toFixed(2)} урона.`);
    }
    this.checkWeapon();
  }
  checkWeapon() {
    if (this.weapon.isBroken() && this.weaponIndex < this.weapons.length - 1) {
      this.weapon = new this.weapons[++this.weaponIndex]();
      console.log(`${this.name} теперь использует: ${this.weapon.name}.`);
    }
  }
  tryAttack(enemy) {
    if (!enemy || enemy.isDead()) return false;
    const samePosition = this.position === enemy.position;
    const distance = samePosition ? 1 : Math.abs(this.position - enemy.position);
    if (distance > this.weapon.range) return false;
    this.weapon.takeDamage(10 * this.getLuck());
    this.checkWeapon();
    const damage = this.getDamage(distance);
    if (samePosition) {
      enemy.moveRight(1);
      enemy.takeAttack(damage * 2);
    } else enemy.takeAttack(damage);
    return true;
  }
  chooseEnemy(players) {
    return players.filter(player => player !== this && !player.isDead())
      .sort((a, b) => a.life - b.life || Math.abs(this.position - a.position) - Math.abs(this.position - b.position))[0] || null;
  }
  moveToEnemy(enemy) {
    if (!enemy) return;
    const difference = enemy.position - this.position;
    if (Math.abs(difference) > this.weapon.range) this.move(difference < 0 ? -this.speed : this.speed);
  }
  turn(players) {
    if (this.isDead()) return;
    const enemy = this.chooseEnemy(players);
    if (!enemy) return;
    this.moveToEnemy(enemy);
    this.tryAttack(enemy);
  }
  attackPlayer(enemy) { return this.tryAttack(enemy); }
  protect(damage) { return this.takeAttack(damage); }
  spell(enemy) { return this.tryAttack(enemy); }
}

class Warrior extends Player {
  constructor(position, name) { super(position, name); Object.assign(this, { life: 120, speed: 2, description: 'Воин', weapon: new Sword() }); this.weapons = [Sword, Knife, Arm]; this.weaponIndex = 0; }
  takeDamage(damage) {
    if (this.life < 60 && this.magic > 0 && this.getLuck() > 0.8) {
      const absorbed = Math.min(damage, this.magic);
      this.magic -= absorbed;
      damage -= absorbed;
    }
    super.takeDamage(damage);
  }
}
class Archer extends Player {
  constructor(position, name) { super(position, name); Object.assign(this, { life: 80, magic: 35, attack: 5, agility: 10, description: 'Лучник', weapon: new Bow() }); this.weapons = [Bow, Knife, Arm]; this.weaponIndex = 0; }
  getDamage(distance) {
    if (!(distance > 0) || distance > this.weapon.range) return 0;
    return (this.attack + this.weapon.getDamage()) * this.getLuck() * distance / this.weapon.range;
  }
}
class Mage extends Player {
  constructor(position, name) { super(position, name); Object.assign(this, { life: 70, magic: 100, attack: 5, agility: 8, description: 'Маг', weapon: new Staff() }); this.weapons = [Staff, Knife, Arm]; this.weaponIndex = 0; }
  takeDamage(damage) {
    if (this.magic > 50) { super.takeDamage(damage / 2); this.magic = Math.max(0, this.magic - 12); }
    else super.takeDamage(damage);
  }
}
class Dwarf extends Warrior {
  constructor(position, name) { super(position, name); Object.assign(this, { life: 130, attack: 15, luck: 20, description: 'Гном', weapon: new Axe() }); this.weapons = [Axe, Knife, Arm]; this.weaponIndex = 0; this.receivedHits = 0; }
  takeAttack(damage) {
    this.receivedHits += 1;
    if (this.receivedHits % 6 === 0 && this.getLuck() > 0.5) damage /= 2;
    super.takeAttack(damage);
  }
}
class Crossbowman extends Archer {
  constructor(position, name) { super(position, name); Object.assign(this, { life: 85, attack: 8, agility: 20, luck: 15, description: 'Арбалетчик', weapon: new LongBow() }); this.weapons = [LongBow, Knife, Arm]; this.weaponIndex = 0; }
}
class Demiurge extends Mage {
  constructor(position, name) { super(position, name); Object.assign(this, { life: 80, magic: 120, attack: 6, luck: 12, description: 'Демиург', weapon: new StormStaff() }); this.weapons = [StormStaff, Knife, Arm]; this.weaponIndex = 0; }
  getDamage(distance) {
    const damage = super.getDamage(distance);
    return this.magic > 0 && this.getLuck() > 0.6 ? damage * 1.5 : damage;
  }
}

function play(players, maxRounds = 1000) {
  if (!Array.isArray(players) || players.length === 0) throw new TypeError('players должен быть непустым массивом.');
  let rounds = 0;
  while (players.filter(player => !player.isDead()).length > 1 && rounds < maxRounds) {
    for (const player of players) if (!player.isDead()) player.turn(players);
    rounds += 1;
  }
  const survivors = players.filter(player => !player.isDead());
  if (survivors.length === 1) console.log(`Победитель: ${survivors[0].name} (${survivors[0].description}).`);
  else console.log('Бой завершён без единственного победителя.');
  return survivors.length === 1 ? survivors[0] : null;
}

module.exports = { Weapon, Arm, Bow, Sword, Knife, Staff, LongBow, Axe, StormStaff, Player, Warrior, Archer, Mage, Dwarf, Crossbowman, Demiurge, play };

if (require.main === module) {
  play([new Warrior(0, 'Алёша Попович'), new Archer(8, 'Леголас'), new Mage(16, 'Гендальф')]);
}
