import { CONFIG } from "./config.js";
import { Barge } from "./barge.js";
import { Capstan } from "./capstan.js";
import { AnchorChain } from "./chain.js";

export class Room {
  constructor(config = CONFIG.room) {
    this.config = config;
    this.outer = { x: 0, y: 0, width: 0, height: 0 };
    this.walkable = { x: 0, y: 0, width: 0, height: 0 };
    this.walls = [];
    this.hearth = { x: 0, y: 0, width: 0, height: 0, glowX: 0, glowY: 0, glowRadius: 0 };
    this.channels = [];
    this.capstans = (config.capstans || []).map((c) => new Capstan(c));
    this.chains = (config.chains || []).map((ch) => new AnchorChain(ch));
    this.barges = (config.barges || []).map((b) => new Barge(b));
    this.obstacles = [];
    this.zones = [];
  }

  resize(viewportWidth, viewportHeight) {
    const c = this.config;
    const marginX = Math.max(12, Math.floor(viewportWidth * c.marginXRatio));
    const marginY = Math.max(12, Math.floor(viewportHeight * c.marginYRatio));
    const wall = Math.min(c.wallThickness, Math.floor(Math.min(viewportWidth, viewportHeight) * 0.06));

    const outerWidth = Math.max(120, viewportWidth - marginX * 2);
    const outerHeight = Math.max(120, viewportHeight - marginY * 2);

    this.outer = {
      x: marginX,
      y: marginY,
      width: outerWidth,
      height: outerHeight,
      wallThickness: wall,
    };

    this.walkable = {
      x: marginX + wall,
      y: marginY + wall,
      width: Math.max(60, outerWidth - wall * 2),
      height: Math.max(60, outerHeight - wall * 2),
    };

    // Perimeter stone walls
    this.walls = [
      { x: this.outer.x, y: this.outer.y, width: outerWidth, height: wall }, // top
      { x: this.outer.x, y: this.outer.y + outerHeight - wall, width: outerWidth, height: wall }, // bottom
      { x: this.outer.x, y: this.outer.y, width: wall, height: outerHeight }, // left
      { x: this.outer.x + outerWidth - wall, y: this.outer.y, width: wall, height: outerHeight }, // right
    ];

    // Glowing hearth embedded in the north wall
    const hearthWidth = Math.floor(this.walkable.width * c.hearth.widthRatio);
    const hearthHeight = Math.min(c.hearth.depth, Math.floor(this.walkable.height * 0.16));
    const hearthX = this.walkable.x + Math.floor(this.walkable.width * c.hearth.xOffsetRatio - hearthWidth / 2);
    const hearthY = this.walkable.y - Math.floor(wall * 0.45);

    this.hearth = {
      x: hearthX,
      y: hearthY,
      width: hearthWidth,
      height: hearthHeight,
      glowX: hearthX + hearthWidth / 2,
      glowY: hearthY + hearthHeight * 0.65,
      glowRadius: Math.max(hearthWidth * 0.95, 110),
    };

    // Recessed barge / molten channels across the iron floor
    this.channels = c.channels.map((ch) => ({
      x: this.walkable.x + Math.floor(this.walkable.width * ch.xRatio),
      y: this.walkable.y + Math.floor(this.walkable.height * ch.yRatio),
      width: Math.floor(this.walkable.width * ch.widthRatio),
      height: ch.height,
    }));

    // Reusable cinder-hearth capstans
    for (const capstan of this.capstans) {
      capstan.resize(this.walkable);
    }

    // Reusable heavy barges inside workshop channels
    for (const barge of this.barges) {
      barge.resize(this.channels);
    }

    // Anchor chains connected to capstans (and barges when linked)
    for (const chain of this.chains) {
      chain.resize(this.walkable, this.capstans);
      const barge = this.barges.find((b) => b.chainId === chain.id);
      if (barge) {
        chain.anchorPoint = barge.getAnchorPoint();
      }
    }

    // Temporary workshop obstacles
    this.obstacles = c.obstacles.map((obs) => {
      if (obs.shape === "circle") {
        return {
          ...obs,
          x: this.walkable.x + Math.floor(this.walkable.width * obs.xRatio),
          y: this.walkable.y + Math.floor(this.walkable.height * obs.yRatio),
        };
      }
      return {
        ...obs,
        x: this.walkable.x + Math.floor(this.walkable.width * obs.xRatio),
        y: this.walkable.y + Math.floor(this.walkable.height * obs.yRatio),
      };
    });

    // Non-solid interactive zones
    this.zones = [
      ...this.capstans.map((capstan) => capstan.getInteractionZone()),
      {
        id: "hearth-zone",
        label: "Hearth",
        shape: "rect",
        interactive: true,
        x: hearthX - 10,
        y: hearthY + hearthHeight,
        width: hearthWidth + 20,
        height: 44,
      },
    ];
  }

  getWalkableBounds() {
    return { ...this.walkable };
  }

  getState() {
    return {
      outer: this.outer,
      walkable: this.walkable,
      walls: this.walls,
      hearth: this.hearth,
      channels: this.channels,
      capstans: this.capstans.map((c) => c.getState()),
      chains: this.chains.map((ch) => ch.getState()),
      barges: this.barges.map((b) => b.getState()),
      obstacles: this.obstacles,
      zones: this.zones,
      tileSize: this.config.tileSize,
    };
  }
}
