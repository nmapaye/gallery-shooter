export default class TitleScene extends Phaser.Scene {
    constructor() {
      super('TitleScene');
    }
    preload() {
      // load logo for title screen
      this.load.image('logo', 'https://labs.phaser.io/assets/sprites/phaser3-logo.png');
    }
    create() {
      const { width, height } = this.sys.game.config;
      // title logo and text
      this.add.image(width/2, height/4, 'logo').setOrigin(0.5);
      this.add.text(width/2, height/4 + 80, 'Duck Hunter', {
        fontSize: '48px', fill: '#ffffff'
      }).setOrigin(0.5);
      // instructions
      this.add.text(width/2, height/2 + 20, 'Press SPACE to Start', {
        fontSize: '24px', fill: '#ffff00'
      }).setOrigin(0.5);
      // display top 5 high scores
      const scores = JSON.parse(localStorage.getItem('highScores') || '[]');
      this.add.text(width/2, height/2 + 80, 'Top Scores', {
        fontSize: '32px', fill: '#00ff00'
      }).setOrigin(0.5);
      scores.slice(0,5).forEach((s,i) => {
        this.add.text(width/2, height/2 + 120 + i*30, `${i+1}. ${s}`, {
          fontSize: '20px', fill: '#ffffff'
        }).setOrigin(0.5);
      });
      // start game on SPACE
      this.input.keyboard.once('keydown-SPACE', () => {
        this.scene.start('MainScene');
      });
    }
  }