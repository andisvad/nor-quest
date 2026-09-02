import assert from "node:assert/strict";
import test from "node:test";
import { logicClarity } from "../app/logic-clarity.ts";

test("all 15 existing logic IDs have a substantive explanation", () => {
  assert.equal(Object.keys(logicClarity).length, 15);
  for (let index = 1; index <= 15; index++) {
    const content = logicClarity[`logic-${String(index).padStart(2, "0")}`];
    assert.ok(content.explanation.length > 150);
  }
});

test("nine-ball question specifies the equipment, assumptions and goal", () => {
  const content = logicClarity["logic-04"];
  assert.match(content.prompt, /cel mult două cântăriri/);
  assert.match(content.rules.join(" "), /8 au exact aceeași greutate/);
  assert.match(content.rules.join(" "), /două talere/);
  assert.match(content.rules.join(" "), /nu afișează greutatea în grame/);
  assert.equal(content.solutionCases.length, 3);
  assert.equal(content.commonMistakes.length, 2);
  assert.ok(content.solutionSteps.length >= 3);
});

test("described two-weighing strategy identifies every possible heavy ball", () => {
  for (const heavyWeight of [1.01, 2, 20]) {
    for (let heavy = 1; heavy <= 9; heavy++) {
      let weighings = 0;
      const weigh = (left, right) => {
        weighings++;
        const total = balls => balls.reduce((sum, ball) => sum + (ball === heavy ? heavyWeight : 1), 0);
        return Math.sign(total(left) - total(right));
      };
      const first = weigh([1, 2, 3], [4, 5, 6]);
      const candidates = first > 0 ? [1, 2, 3] : first < 0 ? [4, 5, 6] : [7, 8, 9];
      const second = weigh([candidates[0]], [candidates[1]]);
      const found = candidates[second > 0 ? 0 : second < 0 ? 1 : 2];
      assert.equal(found, heavy);
      assert.equal(weighings, 2);
    }
  }
});
