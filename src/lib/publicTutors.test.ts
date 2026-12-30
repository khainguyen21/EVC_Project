import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/client", () => ({
  prisma: {
    tutor: {
      findMany: async () => [
        {
          id: 1,
          name: "Sam Tutor",
          type: "tutor",
          studentId: "9999901",
          createdAt: new Date(),
          updatedAt: new Date(),
          editedOnManageStaffAt: new Date(),
          subjects: [{ id: 1, name: "MATH 071", field: "Mathematics", tutorId: 1 }],
          schedules: [
            { id: 1, day: "Thursday", start: "13:00", end: "16:00", location: "MS-112", tutorId: 1 },
          ],
        },
      ],
    },
    dayOff: {
      findMany: async () => [
        { studentId: "9999901", date: new Date("2027-03-04"), start: 780, end: 960 },
        { studentId: "9999902", date: new Date("2027-03-04"), start: 540, end: 600 },
      ],
    },
  },
}));

import { GET } from "@/app/api/tutors/route";

describe("GET /api/tutors, which anyone can read", () => {
  it("never carries a student ID", async () => {
    const text = await (await GET()).text();
    expect(text).not.toMatch(/studentId|99999\d\d/);
  });

  it("gives only these fields, with that tutor's own days off", async () => {
    const { tutors } = await (await GET()).json();
    expect(Object.keys(tutors[0]).sort()).toEqual(
      ["daysOff", "fields", "id", "name", "schedule", "subjects", "type"].sort(),
    );
    expect(tutors[0].daysOff).toEqual([{ date: "2027-03-04", start: 780, end: 960 }]);
  });
});
