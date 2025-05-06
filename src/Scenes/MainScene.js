import TitleScene from './TitleScene.js';
import CreditsScene from './CreditsScene.js';

class MainScene extends Phaser.Scene {
    constructor() { super('MainScene'); }
    preload() {
      // load Phaser logo from labs as a placeholder asset
      this.load.image('logo', 'https://labs.phaser.io/assets/sprites/phaser3-logo.png');
      // load player image
      this.load.image('player', 'assets/rifle.png');
      this.load.image('player_red', 'assets/rifle_red.png');
      // load bullet placeholder
      this.load.image('bullet', 'https://labs.phaser.io/assets/sprites/bullet.png');
      // load enemy placeholder
      this.load.image('enemy', 'assets/duck_target_yellow.png');
      // load fast enemy (white duck)
      this.load.image('enemy_fast', 'assets/duck_target_white.png');
      // load brown duck enemy
      this.load.image('enemy_brown', 'assets/duck_brown.png');
      // load boss duck
      this.load.image('boss', 'assets/duck_outline_back.png');
      // load water background images
      this.load.image('water1', 'assets/water1.png');
      this.load.image('water2', 'assets/water2.png');
      // load curtain images
      this.load.image('curtain_top', 'assets/curtain_top.png');
      this.load.image('curtain', 'assets/curtain.png');
      // load wood background tile
      this.load.image('bg_wood', 'assets/bg_wood.png');
    }
    init_game() {
      // initialize game state variables
      this.score = 0;
      this.health = 3;
      this.isGameOver = false;
      this.bossSpawned = false;
      this.lastFired = 0;
      this.lastWaterToggle = 0;
      this.tileSize = 64;
      this.enableWaves = localStorage.getItem('disableWaves') !== 'true';
      this.enableCooldown = localStorage.getItem('disableCooldown') !== 'true';
      this.announceWhite = false;
      this.announceBrown = false;
      this.announceBoss = false;
    }
    init()    { 
      this.init_game();
      console.log('init_game() placeholder'); 
    }
    create()  { 
      this.init(); 
      // resume physics and timers in case of restart
      this.physics.world.resume();
      this.time.paused = false;
      // add stage curtains
      const w = this.sys.game.config.width;
      const h = this.sys.game.config.height;
      // top curtain
      this.add.image(w/2, 0, 'curtain_top').setOrigin(0.5, 0).setDepth(2);
      // left curtain
      this.add.image(0, h/2, 'curtain').setOrigin(0, 0.5).setDepth(2);
      // right curtain (flipped)
      this.add.image(w, h/2, 'curtain').setOrigin(1, 0.5).setFlipX(true).setDepth(2);
      // static wood border at top and bottom
      const woodHeight = this.textures.get('bg_wood').getSourceImage().height;
      // top wood strip
      this.add.tileSprite(w/2, 0, w, woodHeight, 'bg_wood')
        .setOrigin(0.5, 0)
        .setScale(1, 0.36)
        .setDepth(1);
      // bottom wood strip
      this.add.tileSprite(w/2, h, w, woodHeight, 'bg_wood')
        .setOrigin(0.5, 1)
        .setScale(1, 0.36)
        .setDepth(1);
      // note for navigation
      this.add.text(w - 16, 16, 'M: Title    C: Credits', {
        fontSize: '16px', fill: '#ffff00'
      }).setOrigin(1, 0).setDepth(4);
      // create a grid of water tiles
      this.waterTiles = [];
      const cols = Math.ceil(this.sys.game.config.width / this.tileSize);
      const rows = Math.ceil(this.sys.game.config.height / this.tileSize);
      const overlapFactor = 1.2;
      const totalRows = rows;
      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
          const x = col * this.tileSize + this.tileSize / 2;
          const y = row * this.tileSize + this.tileSize / 2;
          const tile = this.add.image(x, y, 'water1')
            .setDisplaySize(this.tileSize * overlapFactor, this.tileSize * overlapFactor)
            .setDepth(row - totalRows);
          this.waterTiles.push(tile);
        }
      }
      console.log('create() hit');
      // position score & health bottom-left
      this.scoreText = this.add.text(16, this.sys.game.config.height - 32,
        'Score: ' + this.score, { fontSize: '24px', fill: '#ffffff' })
        .setOrigin(0,1).setDepth(4);
      this.healthText = this.add.text(16, this.sys.game.config.height - 8,
        'Health: ' + this.health, { fontSize: '24px', fill: '#ff0000' })
        .setOrigin(0,1).setDepth(4);
      // display the loaded logo in the center of the canvas
      this.add.image(400, 300, 'logo');
      // create player avatar at bottom center with physics
      this.player = this.physics.add.image(400, 550, 'player')
        .setCollideWorldBounds(true)
        .setScale(0.2)
        .setDepth(3);
      // set up keyboard cursors
      this.cursors = this.input.keyboard.createCursorKeys();
      // create group for bullets
      this.bullets = this.physics.add.group();
      // set up fire key
      this.spacebar = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);

      // create group for enemies
      // global key bindings
      this.input.keyboard.on('keydown-M', () => this.scene.start('TitleScene'));
      this.input.keyboard.on('keydown-C', () => this.scene.start('CreditsScene'));
      this.enemies = this.physics.add.group();
      // spawn an enemy every second
      this.time.addEvent({
        delay: 1000,
        callback: () => {
          if (this.bossSpawned) return;
          if (this.score < 0) return;
          const x = Phaser.Math.Between(50, this.sys.game.config.width - 50);
          const enemy = this.enemies.create(x, 50, 'enemy')
            .setCollideWorldBounds(true)
            .setBounce(1, 1)
            .setVelocityX(100)
            .setVelocityY(20);
        },
        loop: true
      });
      // enable collisions and bouncing between yellow ducks
      this.physics.add.collider(this.enemies, this.enemies);
      // fast enemy group (white ducks)
      this.fastEnemies = this.physics.add.group();
      // spawn fast white ducks less often
      this.time.addEvent({
        delay: 3000,
        callback: () => {
            if (this.bossSpawned) return;
            if (this.score < 500) return;
            // spawn at left or right edge
            const centerX = this.sys.game.config.width / 2;
            const spawnLeft = Phaser.Math.Between(0, 1) === 0;
            const x2 = spawnLeft ? 50 : this.sys.game.config.width - 50;
            const fast = this.fastEnemies.create(x2, 50, 'enemy_fast')
              .setCollideWorldBounds(true)
              .setBounce(1, 0)
              .setVelocityX(spawnLeft ? 600 : -600)
              .setVelocityY(60);
            fast.hasFlipped = false;
        },
        loop: true
      });
      // brown duck enemy group (requires two hits, penalizes score)
      this.brownEnemies = this.physics.add.group();
      // spawn brown ducks rarely
      this.time.addEvent({
        delay: 7000,
        callback: () => {
          if (this.score < 1000) return;
          const bx = Phaser.Math.Between(50, this.sys.game.config.width - 50);
          const brown = this.brownEnemies.create(bx, 50, 'enemy_brown')
            .setVelocityY(30);
          brown.hits = 0;
        },
        loop: true
      });
      // group for boss
      this.bossGroup = this.physics.add.group();

      // set duck layers above wood
      this.enemies.setDepth(2);
      this.fastEnemies.setDepth(2);
      this.brownEnemies.setDepth(2);
      this.bossGroup.setDepth(2);
      // handle bullets hitting brown ducks
      this.physics.add.overlap(this.bullets, this.brownEnemies, (bullet, brown) => {
        bullet.destroy();
        brown.hits++;
        if (brown.hits < 2) {
          // flash tint to indicate hit
          brown.setTint(0xffaa00);
          this.time.delayedCall(200, () => brown.clearTint());
        } else {
          // on second hit: explode and penalize score
          // create burst of pellets
          for (let i = 0; i < 8; i++) {
            const angle = Phaser.Math.FloatBetween(0, Math.PI * 2);
            const pellet = this.bullets.create(brown.x, brown.y, 'bullet');
            pellet.setVelocity(Math.cos(angle) * 200, Math.sin(angle) * 200);
            pellet.isBrownPellet = true;
          }
          brown.destroy();
          this.score -= 100;
          this.scoreText.setText('Score: ' + this.score);
        }
      });
      // detect collision between bullets and enemies
      this.physics.add.overlap(this.bullets, this.enemies, (bullet, enemy) => {
        bullet.destroy();
        enemy.destroy();
        this.score += 10;
        this.scoreText.setText('Score: ' + this.score);
        console.log('Score:', this.score);
      });
      // detect collision between bullets and fast enemies
      this.physics.add.overlap(this.bullets, this.fastEnemies, (bullet, fast) => {
        bullet.destroy();
        fast.destroy();
        this.score += 20;
        this.scoreText.setText('Score: ' + this.score);
      });

      // boss can now be damaged by normal pellets, but brown pellets do 5x damage
      this.physics.add.overlap(this.bullets, this.bossGroup, (bullet, boss) => {
        // destroy bullet
        bullet.destroy();
        // initialize boss remaining health counter if absent
        if (boss.healthCounter === undefined) {
          // 4 brown hits or 20 normal hits needed (5×)
          boss.healthCounter = 4 * 5;
        }
        // apply damage
        if (bullet.isBrownPellet) {
          boss.healthCounter -= 5;
        } else {
          boss.healthCounter -= 1;
        }
        // flash red on hit
        boss.setTint(0xff0000);
        this.time.delayedCall(200, () => boss.clearTint());
        // check death
        if (boss.healthCounter <= 0) {
          boss.destroy();
          this.victory();
        }
      });

      // boss collides with player to drain score
      this.physics.add.overlap(this.player, this.bossGroup, (player, boss) => {
        this.score -= 10;
        this.scoreText.setText('Score: ' + this.score);
        if (this.score <= 0) this.gameOver();
      });

      // detect collision between player and enemies
      this.physics.add.overlap(this.player, this.enemies, (player, enemy) => {
        enemy.destroy();
        this.health--;
        this.healthText.setText('Health: ' + this.health);
        // flash red rifle when damaged, then revert after 1 second
        if (this.health < 3) {
          this.player.setTexture('player_red').setScale(0.2);
          this.time.delayedCall(1000, () => {
            this.player.setTexture('player').setScale(0.2);
          });
        }
        if (this.health <= 0) {
          this.gameOver();
        }
      });
      // detect collision between player and fast enemies
      this.physics.add.overlap(this.player, this.fastEnemies, (player, fast) => {
        fast.destroy();
        this.health--;
        this.healthText.setText('Health: ' + this.health);
        // flash red and revert logic if needed
        if (this.health < 3) {
          this.player.setTexture('player_red').setScale(0.2);
          this.time.delayedCall(1000, () => {
            this.player.setTexture('player').setScale(0.2);
          });
        }
        if (this.health <= 0) {
          this.gameOver();
        }
      });

      // destroy bullets when they hit world bounds
      this.physics.world.on('worldbounds', (body) => {
        if (!body.gameObject) return;
        const key = body.gameObject.texture.key;
        if (key === 'bullet') {
          body.gameObject.destroy();
        } else if (key === 'boss' && body.blocked.down) {
          this.score -= 10;
          this.scoreText.setText('Score: ' + this.score);
          if (this.score <= 0) this.gameOver();
        }
      });
    }
    update(time, delta) {
      if (this.isGameOver) {
        return;
      }
      // announce white ducks at score 500
      if (this.score >= 500 && !this.announceWhite) {
        this.announceWhite = true;
        const cx = this.sys.game.config.width / 2;
        const bar = this.add.rectangle(cx, 100, this.sys.game.config.width, 40, 0x000000, 0.5)
          .setOrigin(0.5).setDepth(4);
        const t = this.add.text(cx, 100, 'White Ducks Incoming!', {
          fontSize:'32px', fill:'#ffffff'
        }).setOrigin(0.5).setDepth(5);
        this.time.delayedCall(2000, () => { bar.destroy(); t.destroy(); });
      }
      // announce brown ducks at score 1000
      if (this.score >= 1000 && !this.announceBrown) {
        this.announceBrown = true;
        const cx = this.sys.game.config.width / 2;
        const bar = this.add.rectangle(cx, 140, this.sys.game.config.width, 40, 0x000000, 0.5)
          .setOrigin(0.5).setDepth(4);
        const t = this.add.text(cx, 140, 'Brown Ducks Incoming!', {
          fontSize:'32px', fill:'#ffffff'
        }).setOrigin(0.5).setDepth(5);
        this.time.delayedCall(2000, () => { bar.destroy(); t.destroy(); });
      }
      // announce boss at score 2000
      if (this.score >= 2000 && !this.announceBoss) {
        this.announceBoss = true;
        const cx = this.sys.game.config.width / 2;
        const bar = this.add.rectangle(cx, 180, this.sys.game.config.width, 40, 0x000000, 0.5)
          .setOrigin(0.5).setDepth(4);
        const t = this.add.text(cx, 180, 'Boss Incoming!', {
          fontSize:'32px', fill:'#ff0000'
        }).setOrigin(0.5).setDepth(5);
        this.time.delayedCall(2000, () => { bar.destroy(); t.destroy(); });
      }
      // scroll and alternate each water tile
      if (this.enableWaves) {
        if (time > this.lastWaterToggle + 500) {
          this.lastWaterToggle = time;
          this.waterTiles.forEach(tile => {
            // toggle texture
            const key = tile.texture.key === 'water1' ? 'water2' : 'water1';
            tile.setTexture(key);
            // scroll down
            tile.y += 1;
            // wrap to top
            if (tile.y > this.sys.game.config.height + this.tileSize / 2) {
              tile.y = -this.tileSize / 2;
            }
          });
        }
      }
      // spawn boss when reaching 2000 points
      if (!this.bossSpawned && this.score >= 2000) {
        // boss warning alert
        const cx = this.sys.game.config.width / 2;
        const cy = this.sys.game.config.height / 2;
        const bar = this.add.rectangle(cx, cy, this.sys.game.config.width, 50, 0x000000, 0.5)
          .setOrigin(0.5).setDepth(4);
        const warn = this.add.text(
          cx,
          cy,
          'Boss Incoming! Avoid letting SCORE reach 0!',
          { fontSize: '32px', fill: '#ff0000' }
        ).setOrigin(0.5).setDepth(5);
        // remove warning after 3 seconds
        this.time.delayedCall(3000, () => { bar.destroy(); warn.destroy(); });
        this.bossSpawned = true;
        // clear other enemies
        this.enemies.clear(true, true);
        this.fastEnemies.clear(true, true);
        // spawn boss with screensaver bounce
        const boss = this.bossGroup.create(
          this.sys.game.config.width / 2, 50, 'boss'
        )
          .setCollideWorldBounds(true)
          .setBounce(1, 1)
          .setVelocity(200, 100);
        boss.body.onWorldBounds = true;
        boss.hits = 0;
      }
      // player horizontal movement with arcade velocity
      const speed = 300;
      if (this.cursors.left.isDown) {
        this.player.body.setVelocityX(-speed);
        this.player.setFlipX(true);
      } else if (this.cursors.right.isDown) {
        this.player.body.setVelocityX(speed);
        this.player.setFlipX(false);
      } else {
        this.player.body.setVelocityX(0);
      }
      // clamp within bounds
      this.player.x = Phaser.Math.Clamp(this.player.x, 0, this.sys.game.config.width);

      // fire bullet on key press
      if (Phaser.Input.Keyboard.JustDown(this.spacebar) && ( !this.enableCooldown || time > this.lastFired + 500 )) {
        this.lastFired = time;
        const bullet = this.bullets.create(this.player.x, this.player.y - 20, 'bullet');
        bullet.setVelocityY(-500);
        bullet.setCollideWorldBounds(true);
        bullet.body.onWorldBounds = true;
        bullet.isBrownPellet = false;
      }

      // flip fast white ducks when crossing center line
      const midX = this.sys.game.config.width / 2;
      this.fastEnemies.getChildren().forEach(fast => {
        if (!fast.hasFlipped) {
          const vx = fast.body.velocity.x;
          if ((vx > 0 && fast.x >= midX) || (vx < 0 && fast.x <= midX)) {
            fast.setVelocityX(-vx);
            fast.hasFlipped = true;
          }
        }
      });

      // flip yellow ducks to face movement direction
      this.enemies.getChildren().forEach(enemy => {
        const vx = enemy.body.velocity.x;
        enemy.setFlipX(vx < 0);
      });
      // flip white ducks to face movement direction
      this.fastEnemies.getChildren().forEach(fast => {
        const vx = fast.body.velocity.x;
        fast.setFlipX(vx < 0);
      });
      // flip boss to face movement direction
      this.bossGroup.getChildren().forEach(boss => {
        const vx = boss.body.velocity.x;
        boss.setFlipX(vx < 0);
      });

      // handle enemies that leave the screen bottom
      this.enemies.getChildren().forEach(enemy => {
        if (enemy.y > this.sys.game.config.height) {
          enemy.destroy();
          this.health--;
          this.healthText.setText('Health: ' + this.health);
          if (this.health <= 0) {
            this.gameOver();
          }
        }
      });
      // handle fast enemies that leave the screen bottom
      this.fastEnemies.getChildren().forEach(fast => {
        if (fast.y > this.sys.game.config.height) {
          fast.destroy();
          this.health--;
          this.healthText.setText('Health: ' + this.health);
          if (this.health <= 0) {
            this.gameOver();
          }
        }
      });
    }

  // game over handler
  gameOver() {
    this.isGameOver = true;
    // background bar for readability
    const cx = this.sys.game.config.width / 2;
    const cy = this.sys.game.config.height / 2;
    this.add.rectangle(cx, cy + 32, 500, 120, 0x000000, 0.6)
        .setOrigin(0.5)
        .setDepth(6);
    // record high score
    {
      const scores = JSON.parse(localStorage.getItem('highScores') || '[]');
      scores.push(this.score);
      scores.sort((a,b) => b - a);
      if (scores.length > 5) scores.length = 5;
      localStorage.setItem('highScores', JSON.stringify(scores));
    }
    // pause physics and timers
    this.physics.world.pause();
    this.time.paused = true;
    this.add.text(
      this.sys.game.config.width / 2,
      this.sys.game.config.height / 2,
      'Game Over',
      { fontSize: '48px', fill: '#ff0000' }
    ).setOrigin(0.5).setDepth(7);
    // prompt restart
    this.add.text(
      this.sys.game.config.width / 2,
      this.sys.game.config.height / 2 + 64,
      'Press R to Restart',
      { fontSize: '24px', fill: '#ffffff' }
    ).setOrigin(0.5).setDepth(7);
    // restart on R key press
    this.input.keyboard.once('keydown-R', () => {
      this.scene.restart();
    });
  }

  victory() {
    this.isGameOver = true;
    // background bar for readability
    const vcx = this.sys.game.config.width / 2;
    const vcy = this.sys.game.config.height / 2;
    this.add.rectangle(vcx, vcy + 32, 500, 120, 0x000000, 0.6)
        .setOrigin(0.5)
        .setDepth(6);
    // record high score
    {
      const scores = JSON.parse(localStorage.getItem('highScores') || '[]');
      scores.push(this.score);
      scores.sort((a,b) => b - a);
      if (scores.length > 5) scores.length = 5;
      localStorage.setItem('highScores', JSON.stringify(scores));
    }
    this.physics.world.pause();
    this.time.paused = true;
    this.add.text(
      this.sys.game.config.width / 2,
      this.sys.game.config.height / 2,
      'You Win!',
      { fontSize: '48px', fill: '#00ff00' }
    ).setOrigin(0.5).setDepth(7);
    this.add.text(
      this.sys.game.config.width / 2,
      this.sys.game.config.height / 2 + 64,
      'Press R to Restart',
      { fontSize: '24px', fill: '#ffffff' }
    ).setOrigin(0.5).setDepth(7);
    this.input.keyboard.once('keydown-R', () => {
      this.scene.restart();
    });
  }
  
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#000033',
    physics: {
      default: 'arcade',
      arcade: {
        debug: false
      }
    },
    scene: [ TitleScene, MainScene, CreditsScene ]
  };
  
  new Phaser.Game(config);