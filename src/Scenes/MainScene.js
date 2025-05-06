class MainScene extends Phaser.Scene {
    constructor() { super('MainScene'); }
    preload() {
      // load Phaser logo from labs as a placeholder asset
      this.load.image('logo', 'https://labs.phaser.io/assets/sprites/phaser3-logo.png');
      // load player placeholder
      this.load.image('player', 'https://labs.phaser.io/assets/sprites/blue_ball.png');
      // load bullet placeholder
      this.load.image('bullet', 'https://labs.phaser.io/assets/sprites/bullet.png');
      // load enemy placeholder
      this.load.image('enemy', 'https://labs.phaser.io/assets/sprites/red_ball.png');
    }
    init_game() {
      // initialize game state variables
      this.score = 0;
      this.health = 3;
      this.isGameOver = false;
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
      console.log('create() hit');
      // add score text UI
      this.scoreText = this.add.text(16, 16, 'Score: 0', {
        fontSize: '24px',
        fill: '#ffffff'
      });
      // add health text UI
      this.healthText = this.add.text(16, 50, 'Health: ' + this.health, {
        fontSize: '24px',
        fill: '#ff0000'
      });
      // display the loaded logo in the center of the canvas
      this.add.image(400, 300, 'logo');
      // create player avatar at bottom center with physics
      this.player = this.physics.add.image(400, 550, 'player').setCollideWorldBounds(true);
      // set up keyboard cursors
      this.cursors = this.input.keyboard.createCursorKeys();
      // create group for bullets
      this.bullets = this.physics.add.group();
      // set up fire key
      this.spacebar = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);

      // create group for enemies
      this.enemies = this.physics.add.group();
      // spawn an enemy every second
      this.time.addEvent({
        delay: 1000,
        callback: () => {
          const x = Phaser.Math.Between(50, this.sys.game.config.width - 50);
          const enemy = this.enemies.create(x, 50, 'enemy');
          enemy.setVelocityY(100);
        },
        loop: true
      });
      // detect collision between bullets and enemies
      this.physics.add.overlap(this.bullets, this.enemies, (bullet, enemy) => {
        bullet.destroy();
        enemy.destroy();
        this.score += 10;
        this.scoreText.setText('Score: ' + this.score);
        console.log('Score:', this.score);
      });

      // detect collision between player and enemies
      this.physics.add.overlap(this.player, this.enemies, (player, enemy) => {
        enemy.destroy();
        this.health--;
        this.healthText.setText('Health: ' + this.health);
        if (this.health <= 0) {
          this.gameOver();
        }
      });

      // destroy bullets when they hit world bounds
      this.physics.world.on('worldbounds', (body) => {
        if (body.gameObject && body.gameObject.texture.key === 'bullet') {
          body.gameObject.destroy();
        }
      });
    }
    update(time, delta) {
      if (this.isGameOver) {
        return;
      }
      // player horizontal movement with arcade velocity
      const speed = 300;
      if (this.cursors.left.isDown) {
        this.player.body.setVelocityX(-speed);
      } else if (this.cursors.right.isDown) {
        this.player.body.setVelocityX(speed);
      } else {
        this.player.body.setVelocityX(0);
      }
      // clamp within bounds
      this.player.x = Phaser.Math.Clamp(this.player.x, 0, this.sys.game.config.width);

      // fire bullet on key press
      if (Phaser.Input.Keyboard.JustDown(this.spacebar)) {
        const bullet = this.bullets.create(this.player.x, this.player.y - 20, 'bullet');
        bullet.setVelocityY(-500);
        bullet.setCollideWorldBounds(true);
        bullet.body.onWorldBounds = true;
      }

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
    }

  // game over handler
  gameOver() {
    this.isGameOver = true;
    // pause physics and timers
    this.physics.world.pause();
    this.time.paused = true;
    this.add.text(
      this.sys.game.config.width / 2,
      this.sys.game.config.height / 2,
      'Game Over',
      { fontSize: '48px', fill: '#ff0000' }
    ).setOrigin(0.5);
    // prompt restart
    this.add.text(
      this.sys.game.config.width / 2,
      this.sys.game.config.height / 2 + 64,
      'Press R to Restart',
      { fontSize: '24px', fill: '#ffffff' }
    ).setOrigin(0.5);
    // restart on R key press
    this.input.keyboard.once('keydown-R', () => {
      this.scene.restart();
    });
  }
  
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    physics: {
      default: 'arcade',
      arcade: {
        debug: false
      }
    },
    scene: MainScene
  };
  
  new Phaser.Game(config);