const {test} = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const vm = require('node:vm');
const scope = {Math, avoidGameTable:(_start,points)=>points, gameTableBounds:()=>({left:310,right:490,top:440,bottom:540}), LAYOUT:{W:800,H:600,door:{x:400,y:590},boss:{x:400,deskBottom:250}}};
vm.createContext(scope);
vm.runInContext(readFileSync('public/js/pets.js','utf8') + '\nthis.Pet = Pet;',scope);
test('pet can enter, visit an agent, and leave again', () => {
  const pet = new scope.Pet('brioche', () => 0.5);
  pet.setEnabled(true, 0); assert.equal(pet.state, 'waiting');
  pet.update(100000, 16, [{x:300,y:400}]); assert.equal(pet.state, 'entering');
  for(let t=100100;t<160000 && pet.state !== 'waiting';t+=100) pet.update(t,100,[{x:300,y:400}]);
  assert.equal(pet.state, 'waiting');
  pet.setEnabled(false,160000); assert.equal(pet.state, 'hidden');
});
test('animals remain visible until they walk completely beyond a lateral edge', () => {
  for (const width of [600, 800]) for (const kind of ['brioche', 'pria']) {
    scope.LAYOUT.W = width;
    const pet = new scope.Pet(kind, () => .5);
    pet.setEnabled(true,0); pet.update(100000,16,[{x:300,y:400}]);
    let lastX = pet.x;
    for (let t=100100;t<160000 && pet.state !== 'waiting';t+=100) {
      lastX = pet.x; pet.update(t,100,[{x:300,y:400}]);
    }
    assert.equal(pet.state, 'waiting');
    assert.ok(pet.x <= -40 || pet.x >= scope.LAYOUT.W + 40, `${kind} disappeared at ${pet.x}`);
    assert.ok(lastX < 0 || lastX > scope.LAYOUT.W);
  }
});
test('Brioche sometimes produces a visible green cloud during a visit', () => {
  const pet = new scope.Pet('brioche', () => 0);
  pet.setEnabled(true,0); pet.update(100000,16,[{x:300,y:400}]);
  for(let t=100100;t<120000 && pet.state !== 'visiting';t+=100) pet.update(t,100,[{x:300,y:400}]);
  assert.equal(pet.state,'visiting'); assert.equal(pet.fart,true);
  const colors=[], ctx={save(){},restore(){},translate(){},scale(){},fillRect(){colors.push(this.fillStyle)}};
  pet.draw(ctx,pet.until-1000);
  assert.ok(colors.some(c=>String(c).includes('green')), 'green cloud is drawn');
});
