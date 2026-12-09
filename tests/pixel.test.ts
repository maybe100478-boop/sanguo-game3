import { expect, it } from "vitest";
import { intScale } from "../src/rules/pixel";

it("도트 배율은 정수이고 최소 1배", () => {
  expect(intScale(64, 200)).toBe(3);
  expect(intScale(64, 128)).toBe(2);
  expect(intScale(64, 30)).toBe(1);
  expect(intScale(0, 100)).toBe(1);
});
