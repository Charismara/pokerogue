import { describe, it, expect } from "vitest";
import { getModifierPoolForType, ModifierPoolType, modifierTypes } from "#app/modifier/modifier-type";
import { ModifierTier } from "#app/modifier/modifier-tier";
import { ExpCandyModifier } from "#app/modifier/modifier";

const fakeParty = (waveIndex: number) => [
  { scene: { currentBattle: { waveIndex, getBattlerCount: () => 1 } } }
] as any;

describe("Exp. Candy modifiers", () => {
  it("creates modifiers with the right EXP values", () => {
    expect((modifierTypes.EXP_CANDY_XS() as any).expValue).toBe(100);
    expect((modifierTypes.EXP_CANDY_S() as any).expValue).toBe(300);
    expect((modifierTypes.EXP_CANDY_M() as any).expValue).toBe(1000);
    expect((modifierTypes.EXP_CANDY_L() as any).expValue).toBe(3000);
    expect((modifierTypes.EXP_CANDY_XL() as any).expValue).toBe(10000);
  });

  it("registers all five candies with ids and icons", () => {
    for (const key of ["EXP_CANDY_XS", "EXP_CANDY_S", "EXP_CANDY_M", "EXP_CANDY_L", "EXP_CANDY_XL"]) {
      const type: any = modifierTypes[key as keyof typeof modifierTypes]();
      expect(type.iconImage).toBe(key.toLowerCase());
      expect(type.group).toBe("exp_candy");
    }
  });

  it("only offers XS in the first section (waves 1-10)", () => {
    const pool = getModifierPoolForType(ModifierPoolType.PLAYER);
    const entries = (Object.values(pool) as any[]).flat()
      .filter(e => e.modifierType.id && e.modifierType.id.startsWith("EXP_CANDY"));
    expect(entries.length).toBe(5);

    const weightAt = (id: string, wave: number) => {
      const entry = entries.find(e => e.modifierType.id === id);
      return typeof entry.weight === "function" ? entry.weight(fakeParty(wave)) : entry.weight;
    };

    for (const wave of [1, 5, 10]) {
      expect(weightAt("EXP_CANDY_XS", wave)).toBeGreaterThan(0);
      expect(weightAt("EXP_CANDY_S", wave)).toBe(0);
      expect(weightAt("EXP_CANDY_M", wave)).toBe(0);
      expect(weightAt("EXP_CANDY_L", wave)).toBe(0);
      expect(weightAt("EXP_CANDY_XL", wave)).toBe(0);
    }
    expect(weightAt("EXP_CANDY_S", 11)).toBeGreaterThan(0);
    expect(weightAt("EXP_CANDY_M", 21)).toBeGreaterThan(0);
    expect(weightAt("EXP_CANDY_L", 31)).toBeGreaterThan(0);
    expect(weightAt("EXP_CANDY_XL", 41)).toBeGreaterThan(0);
    expect(weightAt("EXP_CANDY_XL", 40)).toBe(0);
  });

  it("places XS/S in COMMON, M in GREAT, L/XL in ULTRA", () => {
    const pool = getModifierPoolForType(ModifierPoolType.PLAYER);
    const tierOf = (id: string) => {
      for (const [tier, entries] of Object.entries(pool)) {
        if ((entries as any[]).some(e => e.modifierType.id === id)) {
          return ModifierTier[Number(tier)];
        }
      }
      return null;
    };
    expect(tierOf("EXP_CANDY_XS")).toBe("COMMON");
    expect(tierOf("EXP_CANDY_S")).toBe("COMMON");
    expect(tierOf("EXP_CANDY_M")).toBe("GREAT");
    expect(tierOf("EXP_CANDY_L")).toBe("ULTRA");
    expect(tierOf("EXP_CANDY_XL")).toBe("ULTRA");
  });

  it("apply() unshifts an ExpPhase for the target party member", () => {
    const unshifted: any[] = [];
    const scene: any = {
      currentBattle: { waveIndex: 5, getBattlerCount: () => 1 },
      getParty: () => [fakePokemon],
      unshiftPhase: (p: any) => unshifted.push(p),
    };
    const fakePokemon: any = { id: 42, scene };
    const type: any = modifierTypes.EXP_CANDY_M();
    const modifier: ExpCandyModifier = type.newModifier(fakePokemon);
    expect(modifier).toBeInstanceOf(ExpCandyModifier);
    expect(modifier.apply([fakePokemon])).toBe(true);
    expect(unshifted.length).toBe(1);
    expect(unshifted[0].constructor.name).toBe("ExpPhase");
  });
});
