import express from "express";
import { protect } from "@/middleware/protection.js";
import { requirePermission } from "@/middleware/authorization.js";
import { validate } from "@/middleware/validation.js";
import { roomController } from "./room.controller.js";
import {
  createRoomReqSchema,
  roomIdReqSchema,
  roomListReqSchema,
  roomTimetableReqSchema,
  updateRoomReqSchema,
} from "./room.schema.js";

const roomRouter = express.Router();
roomRouter.use(protect);
roomRouter.get("/", requirePermission("rooms", "view"), validate(roomListReqSchema), roomController.getRooms);
roomRouter.post(
  "/",
  requirePermission("rooms", "create"),
  validate(createRoomReqSchema),
  roomController.createRoom,
);
roomRouter.get(
  "/:roomId/timetable",
  requirePermission("rooms", "view"),
  validate(roomTimetableReqSchema),
  roomController.getRoomTimetable,
);
roomRouter.get("/:roomId", requirePermission("rooms", "view"), validate(roomIdReqSchema), roomController.getRoom);
roomRouter.patch(
  "/:roomId",
  requirePermission("rooms", "update"),
  validate(updateRoomReqSchema),
  roomController.updateRoom,
);
roomRouter.delete(
  "/:roomId",
  requirePermission("rooms", "delete"),
  validate(roomIdReqSchema),
  roomController.deleteRoom,
);

export default roomRouter;
