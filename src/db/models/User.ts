/**
 * Mongoose User schema enforcing unique emails and a single agent/admin account constraint.
 */
import mongoose, {
  Schema,
  type HydratedDocument,
  type Model,
} from "mongoose";
import { USER_ROLES } from "../../config/constants.js";
import type { UserRole } from "../../types/domain.js";

export interface IUser {
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  createdAt: Date;
  updatedAt: Date;
}

export type UserDocument = HydratedDocument<IUser>;

const userSchema = new Schema<IUser>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    role: {
      type: String,
      enum: USER_ROLES,
      required: true,
      default: "customer",
    },
  },
  {
    timestamps: true,
  },
);

userSchema.index(
  { role: 1 },
  {
    unique: true,
    partialFilterExpression: { role: "agent" },
  },
);

export const User: Model<IUser> =
  mongoose.models.User ?? mongoose.model<IUser>("User", userSchema);
