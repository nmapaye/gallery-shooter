// src/Scenes/CreditsScene.js
export default class CreditsScene extends Phaser.Scene {
    constructor() {
      super('CreditsScene');
    }
    create() {
      const { width, height } = this.sys.game.config;
  
      // Header
      this.add.text(width/2, height/5, 'Credits & Controls', {
        fontSize: '36px', fill: '#ffffff'
      }).setOrigin(0.5);
  
      // Creator credit
      this.add.text(width/2, height/5 + 60, 'Created by Nathaniel Mapaye', {
        fontSize: '24px', fill: '#ffff00'
      }).setOrigin(0.5);
  
      // Asset credit
      this.add.text(width/2, height/5 + 100, 'Art & Sound: Kenney Asset Packs', {
        fontSize: '20px', fill: '#ffffff'
      }).setOrigin(0.5);
  
      // Controls instructions
      this.add.text(
        width/2, height/2 - 20,
        '← →: Move   SPACE: Shoot\nW: Toggle Waves   F: Toggle Fire Rate\nM: Back to Title',
        { fontSize: '20px', fill: '#00ff00', align: 'center' }
      ).setOrigin(0.5);
  
      // Link back to title
      this.add.text(width/2, height - 60, 'Press M to return to Title', {
        fontSize: '18px', fill: '#ffffff'
      }).setOrigin(0.5);
  
      // Key listeners
      this.input.keyboard.on('keydown-M', () => this.scene.start('TitleScene'));
      this.input.keyboard.on('keydown-W', () => {
        const ms = this.scene.get('MainScene');
        ms.enableWaves = !ms.enableWaves;
        localStorage.setItem('disableWaves', (!ms.enableWaves).toString());
      });
      this.input.keyboard.on('keydown-F', () => {
        const ms = this.scene.get('MainScene');
        ms.enableCooldown = !ms.enableCooldown;
        localStorage.setItem('disableCooldown', (!ms.enableCooldown).toString());
      });
    }
  }