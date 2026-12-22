import assert from "node:assert/strict";
import test from "node:test";
import { Types } from "mongoose";
import LeadRepository from "@/repositories/lead.repository";
import leadService from "@/services/lead.service";

test("lead note service appends a trimmed note with its authorized actor", async (context) => {
  const original = LeadRepository.addNote;
  let saved: Parameters<typeof LeadRepository.addNote>[1] | undefined;
  LeadRepository.addNote = async (_id, note) => {
    saved = note;
    return { _id: new Types.ObjectId("111111111111111111111111"), notes: [note] } as never;
  };
  context.after(() => { LeadRepository.addNote = original; });

  const lead = await leadService.addNote("222222222222222222222222", "  isolated note  ", "333333333333333333333333");
  assert.equal(lead.notes[0]?.note, "isolated note");
  assert.equal(saved?.note, "isolated note");
  assert.equal(saved?.createdBy?.toString(), "333333333333333333333333");
});

test("lead note service rejects empty and oversized notes before persistence", async () => {
  await assert.rejects(leadService.addNote("222222222222222222222222", "  ", "333333333333333333333333"), /Note cannot be empty/);
  await assert.rejects(leadService.addNote("222222222222222222222222", "x".repeat(5001), "333333333333333333333333"), /5000 characters/);
});
