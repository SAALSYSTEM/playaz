import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html=readFileSync(new URL('../public/spiele/riffbande.html',import.meta.url),'utf8');
const source=html.match(/<script id="engine">([\s\S]*?)<\/script>/)[1];
const R=Function(source+'\nreturn Reef;')();

test('Alle 24 Level sind mit drei Sternen lösbar und reproduzierbar',()=>{
  assert.equal(R.levels.length,24);
  for(let n=1;n<=24;n++){
    const game=R.newGame(n), replay=R.newGame(n);
    const route=[];
    while(R.state(game)==='playing'){
      const path=R.hint(game);
      assert.ok(R.valid(game,path),'Kein legaler Tipp in Level '+n);
      route.push(path);
      assert.ok(R.play(game,path));
      assert.equal(game.board.length,36);
      assert.ok(game.board.every(t=>Number.isInteger(t)&&t>=0&&t<game.types));
    }
    assert.equal(R.stars(game),3,'Level '+n);
    for(const p of route) R.play(replay,p);
    assert.deepEqual(replay,game);
    assert.equal(R.play(game,route[0]),null);
  }
});
test('Ungültige Züge ändern nichts. Diagonale Nachbarn sind erlaubt.',()=>{
  const game=R.newGame(1), snapshot=structuredClone(game);
  for(const p of [[],[0],[0,7],[0,1,2],[0,7,0],[0,7,13,7],[0,7,13,14,7],[0,7,13,14,7,0],[0,7,13,0],[0,7,14,28],[0,7,14,-1],[0,7,14,36]]){
    assert.equal(R.play(game,p),null);
    assert.deepEqual(game,snapshot);
  }
  assert.equal(R.adjacent(5,6),false);
  assert.deepEqual(R.play(game,[0,7,14]).removed,[0,7,14]);
  assert.equal(game.moves,7);
  assert.equal(game.left[0],3);
});
test('Ein Ring entfernt auch entfernte Artgenossen. Blasen sind ortsfest.',()=>{
  const s=R.newGame(1);
  s.board.fill(2);
  for(const i of [0,1,6,7,35]) s.board[i]=1;
  s.foam=[1,21,35];
  const result=R.play(s,[0,1,7,6,0]);
  assert.ok(result.ring);
  assert.deepEqual(result.removed,[0,1,6,7,35]);
  assert.equal(s.left[1],1);
  assert.deepEqual(s.foam,[21]);
  assert.equal(result.drops[35],1);
  assert.equal(result.drops[21],0);
});
test('Sieg auf den letzten Zug, Niederlage und Sterneschwellen',()=>{
  for(const [moves,goal,expected,stars] of [[1,3,'won',1],[1,4,'lost',0],[2,3,'won',2],[4,3,'won',3]]){
    const s=R.newGame(1);
    s.moves=moves;s.left={0:goal};
    R.play(s,[0,7,14]);
    assert.equal(R.state(s),expected);
    assert.equal(R.stars(s),stars);
  }
});
test('Auch abweichende Spielverläufe bleiben bis zum Ende spielbar',()=>{
  for(let n=1;n<=24;n++){
    const s=R.newGame(n);
    while(R.state(s)==='playing'){
      const p=R.hint(s).slice(0,3);
      assert.ok(R.play(s,p));
    }
    assert.ok(['won','lost'].includes(R.state(s)));
  }
});
