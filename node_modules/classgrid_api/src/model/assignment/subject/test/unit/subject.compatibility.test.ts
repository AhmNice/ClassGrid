import { isSubjectCompatibleWithClassArm } from "../../subject.compatibility.js";

const tracks = [null, "science", "arts", "commercial"] as const;

describe("isSubjectCompatibleWithClassArm", () => {
  it.each(
    tracks.flatMap((armTrackId) =>
      tracks.map((subjectTrackId) => [armTrackId, subjectTrackId]),
    ),
  )(
    "allows SS arm track %s to receive subject track %s only when matching or general",
    (armTrackId, subjectTrackId) => {
      expect(
        isSubjectCompatibleWithClassArm(
          "SS",
          armTrackId,
          ["SS"],
          subjectTrackId,
        ),
      ).toBe(subjectTrackId === null || armTrackId === subjectTrackId);
    },
  );

  it.each(tracks)(
    "ignores track compatibility for JSS arm track %s",
    (armTrackId) => {
      for (const subjectTrackId of tracks) {
        expect(
          isSubjectCompatibleWithClassArm(
            "JSS",
            armTrackId,
            ["JSS"],
            subjectTrackId,
          ),
        ).toBe(true);
      }
    },
  );

  it("rejects subjects that do not include the class stage", () => {
    expect(isSubjectCompatibleWithClassArm("JSS", null, ["SS"], null)).toBe(
      false,
    );
    expect(
      isSubjectCompatibleWithClassArm("SS", "science", ["JSS"], "science"),
    ).toBe(false);
  });
});
