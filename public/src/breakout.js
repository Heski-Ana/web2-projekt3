// konstante
const canvas_width = 1500;
const canvas_height = 800;

const brick_rows = 5;
const brick_columns = 10;
const brick_horizontal_space = 30;
const brick_vertical_space = 15;
const points = 60;
const plain = 0.6 * canvas_height;
const brick_width =
  (canvas_width - (brick_columns + 1) * brick_horizontal_space) / brick_columns;
const brick_height =
  (canvas_height - (brick_rows + 1) * brick_vertical_space - (points + plain)) /
  brick_rows;
const x_dist = 30;
const y_dist = 15;

const paddle_width = 2 * brick_width;
const paddle_height = brick_height;
const paddle_coords = {
  x: canvas_width / 2 - paddle_width / 2,
  y: canvas_height - brick_vertical_space - paddle_height,
  colour: "rgb(200,200,200)",
};
const paddle_speed = 8;
const ball_width = 20;
const ball_coords = {
  x: canvas_width / 2 - ball_width / 2,
  y: paddle_coords.y - ball_width,
  colour: "rgb(255,255,255)",
};
const ball_speed = 1.5;
const speed_increase = 0.02;

const colours = [
  "rgb(153, 51, 0)",
  "rgb(255, 0, 0)",
  "rgb(255, 153, 204)",
  "rgb(0, 255, 0)",
  "rgb(255, 255, 153)",
];

// objekt koji predstavlja iscrtani pravokutnik (lopticu, palicu, ciglicu)
class Block {
  constructor(x, y, width, height, colour, speed_x = 0, speed_y = 0) {
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
    this.colour = colour;

    this.speed_x = speed_x;
    this.speed_y = speed_y;
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   */
  draw(ctx) {
    ctx.shadowBlur = 5;
    ctx.shadowColor = "lightgray";
    ctx.shadowOffsetX = 2;
    ctx.shadowOffsetY = 2;
    ctx.fillStyle = this.colour;
    ctx.fillRect(this.x, this.y, this.width, this.height);
  }

  /**
   * @param {Block} other
   */
  detect_collision(other) {
    // kolizija se računa za sva četiri moguća smjera dolaska te se kao kolizija uzima onaj gdje je nađeno preklapanje najveće
    // izračun preklapanja dvaju bloka po x osi
    let colliding_edge_1 = Math.min(this.x + this.width, other.x + other.width);
    let colliding_edge_2 = Math.max(this.x, other.x);
    const overlap_x = colliding_edge_1 - colliding_edge_2;

    // izračun preklapanja dvaju bloka po y osi
    colliding_edge_1 = Math.min(this.y + this.height, other.y + other.height);
    colliding_edge_2 = Math.max(this.y, other.y);
    const overlap_y = colliding_edge_1 - colliding_edge_2;

    if (overlap_x <= 0 || overlap_y <= 0) {
      return [false, false]; // blokovi nisu u koliziji
    }

    if (overlap_x < overlap_y) //kolizija po vertikalnom bridu
    {
      return [true, false];
    }
    return [false, true]; //kolizija po horizontalnom bridu
  }
}

class Paddle extends Block {
  constructor(x, y, width, height, colour, speed_x, speed_y) {
    super(x, y, width, height, colour, speed_x, speed_y);
    this.moving_left = false;
    this.moving_right = false;
  }

  // računanje nove pozicije palice u ovisnosti o pritisku na strelice
  // ažuriranje x pozicije palice
  update() {
    let new_x;
    if (this.moving_left) {
      new_x = this.x - this.speed_x;

      if (new_x >= 0) {
        this.x -= this.speed_x;
      }
    }
    if (this.moving_right) {
      new_x = this.x + this.speed_x;

      if (new_x + this.width <= canvas_width) {
        this.x += this.speed_x;
      }
    }
  }
}

class Brick extends Block {
  constructor(x, y, width, height, colour) {
    super(x, y, width, height, colour);
  }
}

class Ball extends Block {
  constructor(x, y, width, height, colour, speed_x, speed_y) {
    super(x, y, width, height, colour);
    this.speed_x = speed_x;
    this.speed_y = speed_y;
  }

  increase_speed() {
    // povećanje brzine po x i y osima
    const increment_x = this.speed_x < 0 ? -speed_increase : speed_increase;
    const increment_y = this.speed_y < 0 ? -speed_increase : speed_increase;
    this.speed_x += increment_x;
    this.speed_y += increment_y;
  }

  /**
   * @param {Paddle} paddle
   */
  update(paddle) {
    let new_x = this.x + this.speed_x;
    if (
      new_x + this.width >= canvas_width || // right edge collision
      new_x <= 0 // left edge collision
    ) {
      this.speed_x = -this.speed_x;
    }

    let new_y = this.y + this.speed_y;
    if (new_y < 0) //top edge collision
    {
      this.speed_y = -this.speed_y;
    }
    if (new_y + this.height >= canvas_height) // bottom collision
    {
      return "game_over";
    }

    // palica
    // paddle hit
    const paddle_collisions = this.detect_collision(paddle);
    if (paddle_collisions[0] || paddle_collisions[1]) {
      this.speed_y = -this.speed_y;
      this.y = paddle.y - this.height;
    }

    this.x += this.speed_x;
    this.y += this.speed_y;
  }
}

class Game {
  /**
   * @param {CanvasRenderingContext2D} ctx
   */
  constructor() {
    /** @type {HTMLCanvasElement} */
    const c = document.getElementById("game_area");
    this.ctx = c.getContext("2d");
    this.bricks = [];
    // stvaranje početnog rasporeda ciglica
    for (let i = 0; i < brick_columns; i++) {
      for (let j = 0; j < brick_rows; j++) {
        this.bricks.push(
          new Brick(
            x_dist + i * x_dist + i * brick_width,
            points + y_dist + j * y_dist + j * brick_height,
            brick_width,
            brick_height,
            colours[j],
          ),
        );
      }
    }

    this.paddle = new Paddle(
      paddle_coords.x,
      paddle_coords.y,
      paddle_width,
      paddle_height,
      paddle_coords.colour,
      paddle_speed,
      0,
    );

    this.ball = new Ball(
      ball_coords.x,
      ball_coords.y,
      ball_width,
      ball_width,
      ball_coords.colour,
      Math.random() < 0.5 ? -ball_speed : ball_speed,
      -ball_speed,
    );

    this.score = 0;
  }

  // iscrtavanje trenutnog i najboljeg rezultata
  draw_scores() {
    let old_score = localStorage.getItem("breakout_high_score");
    let high_score = 0;
    ctx.font = "18px Verdana";
    ctx.fillStyle = "white";
    ctx.shadowBlur = 0;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;
    ctx.textAlign = "right";
    ctx.textBaseline = "top";
    if (old_score == undefined || old_score < this.score) {
      high_score = this.score;
    } else {
      high_score = old_score;
    }
    ctx.fillText(high_score, canvas_width - 100, 20);

    ctx.textAlign = "left";
    ctx.fillText(this.score, 20, 20);
  }

  //iscrtavanje objekata na canvas element
  draw_game() {
    ctx.clearRect(0, 0, canvas_width, canvas_height);
    this.bricks.forEach((brick) => {
      brick.draw(ctx);
    });
    this.paddle.draw(ctx);
    this.ball.draw(ctx);
    this.draw_scores();
  }
  detect_crashes() {
    const tmp_bricks = this.bricks.slice();
    for (let index = tmp_bricks.length - 1; index >= 0; index--) {
      const tmp_brick = tmp_bricks[index]; // kolizija za pojedinačnu ciglicu
      const collisions = this.ball.detect_collision(tmp_brick);
      // collisions = [kolizija s vertikalnim bridom je veća, kolizija s horizontalnim je veća]
      if (collisions[0] == true || collisions[1] == true) // nađena kolizija
      {
        this.bricks.splice(index, 1);
        if (collisions[0]) // kolizija s vertikalnim bridom ciglice
        {
          this.ball.speed_x = -this.ball.speed_x;
        }

        if (collisions[1]) // kolizija s horizontalnim bridom ciglice
        {
          this.ball.speed_y = -this.ball.speed_y;
        }
        this.ball.increase_speed();
        this.score++;
      }
    }
  }

  update_game_area() {
    this.paddle.update();
    let over = this.ball.update(this.paddle);
    if (over == "game_over") // loptica je došla do donjeg ruba
    {
      this.game_over();
      return;
    }
    this.detect_crashes(); // provjera kolizija s ciglicama

    this.draw_game();

    if (this.bricks.length == 0) {
      this.game_won();
      return;
    }
  }

  //funkcije zaslužne za obradu završetka igre

  game_won() {
    this.game_done("GAME WINNER");
  }

  game_over() {
    this.game_done("GAME OVER");
  }

  set_high_score() {
    const old_score = localStorage.getItem("breakout_high_score");
    if (
      old_score == undefined ||
      old_score < this.score
    ) // provjera je li dostignut novi najbolji rezultat
    {
      localStorage.setItem("breakout_high_score", this.score);
    }
  }

  game_done(goodbye_text) {
    this.set_high_score();
    ctx.font = "bold 40px Verdana";
    ctx.fillStyle = "yellow";
    ctx.shadowBlur = 0;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(goodbye_text, canvas_width / 2, canvas_height / 2);
    close_game();
  }
}

// dohvaćanje canvas elementa
/** @type {HTMLCanvasElement} */
const c = document.getElementById("game_area");
const ctx = c.getContext("2d");
let game;
let interval;

// periodično osvježavanje igre
function update_game() {
  game.update_game_area();
}

function start_game() {
  document.getElementById("start_screen").classList.add("not_displayed");
  const my_canvas = document.getElementById("game_area");
  my_canvas.width = canvas_width;
  my_canvas.height = canvas_height;
  my_canvas.classList.remove("not_displayed");
  game.draw_game();
  interval = setInterval(update_game, 6.9);
}

// kraj igre
function close_game() {
  clearInterval(interval);
}

// pritisnut je space tijekom igre
function reset_game() {
  clearInterval(interval);
  document.getElementById("game_area").classList.add("not_displayed");
  document.getElementById("start_screen").classList.remove("not_displayed");
}

// očekivanje pritiska Space za početak ili poništavanje
addEventListener("keydown", (event) => {
  if (event.code === "Space") {
    event.preventDefault();

    const displayed = document.getElementById("game_area").classList;
    if (displayed.contains("not_displayed")) {
      game = new Game();
      start_game();
    } else {
      reset_game();
    }
  }
});

// očekivanje pritiska i otpuštanja tipki strelica
addEventListener("keydown", (event) => {
  if (event.code === "ArrowLeft") {
    if (game === undefined) {
      return;
    }
    event.preventDefault();

    game.paddle.moving_left = true;
  }
});
addEventListener("keyup", (event) => {
  if (event.code === "ArrowLeft") {
    if (game === undefined) {
      return;
    }
    event.preventDefault();

    game.paddle.moving_left = false;
  }
});

addEventListener("keydown", (event) => {
  if (event.code === "ArrowRight") {
    if (game === undefined) {
      return;
    }
    event.preventDefault();

    game.paddle.moving_right = true;
  }
});
addEventListener("keyup", (event) => {
  if (event.code === "ArrowRight") {
    if (game === undefined) {
      return;
    }
    event.preventDefault();

    game.paddle.moving_right = false;
  }
});
