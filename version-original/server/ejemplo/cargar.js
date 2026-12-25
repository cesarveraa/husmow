// Llena la base con personas y mascotas inventadas. Borra lo que haya, así que solo corre en una base local.
import bcrypt from "bcrypt";
import dotenv from "dotenv";
import fs from "fs";
import mongoose from "mongoose";
import path from "path";
import { fileURLToPath } from "url";
import Comment from "../models/Comment.js";
import Conversation from "../models/Conversation.js";
import Message from "../models/Message.js";
import Pet from "../models/Pet.js";
import Post from "../models/Post.js";
import PostPet from "../models/PostPet.js";
import User from "../models/User.js";

dotenv.config();
const url = process.env.MONGO_URL ?? "";
if (!/^mongodb:\/\/(127\.0\.0\.1|localhost)[:/]/.test(url)) {
  console.error("Este script solo corre contra una base local (127.0.0.1 o localhost).");
  process.exit(1);
}

const aqui = path.dirname(fileURLToPath(import.meta.url));
fs.cpSync(path.join(aqui, "imagenes"), path.join(aqui, "../subidas"), { recursive: true });

await mongoose.connect(url);
await Promise.all([Comment, Conversation, Message, Pet, Post, PostPet, User].map((m) => m.deleteMany({})));

const password = await bcrypt.hash("husmow", 10);
const persona = (firstName, lastName, location, occupation) => ({
  firstName, lastName, location, occupation, password,
  email: `${firstName.toLowerCase()}@example.com`, picturePath: `${firstName.toLowerCase()}.png`,
  viewedProfile: 12, impressions: 34,
});
const [ana, bruno, carla] = await User.create([
  persona("Ana", "Quiroga", "Sopocachi", "Veterinaria"),
  persona("Bruno", "Arce", "Miraflores", "Estudiante"),
  persona("Carla", "Rivero", "Obrajes", "Diseñadora"),
]);
for (const u of [ana, bruno, carla]) {
  u.friends = [ana, bruno, carla].filter((o) => o !== u).map((o) => String(o._id));
  await u.save();
}

const [toby] = await Pet.create([
  { userId: ana._id, pName: "Toby", specie: "Dog", breed: "Mestizo", gender: "Male", color: "Canela", age: 4, picturePath: "toby.png" },
  { userId: ana._id, pName: "Mishi", specie: "Cat", breed: "Mestizo", gender: "Female", color: "Naranja", age: 2, picturePath: "mishi.png" },
  { userId: bruno._id, pName: "Luna", specie: "Dog", breed: "Mestizo", gender: "Female", color: "Negro", age: 6, picturePath: "luna.png" },
]);

const publicar = (u, description, foto, likes = []) => ({
  userId: u._id, firstName: u.firstName, lastName: u.lastName, location: u.location, userPicturePath: u.picturePath,
  description, picturePath: [foto], likes: Object.fromEntries(likes.map((l) => [String(l._id), true])),
});
const posts = [];
for (const p of [
  publicar(carla, "Este conejo apareció en mi jardín. ¿Alguien lo reconoce?", "conejo.png", [ana]),
  publicar(bruno, "Luna ya está en casa. ¡Gracias a todos los que ayudaron a buscarla!", "luna.png", [ana, carla]),
  publicar(ana, "Se perdió Toby cerca de la plaza Abaroa. Tiene collar rojo y responde a su nombre.", "toby.png", [bruno, carla]),
]) posts.push(await Post.create(p));

const comentar = (u, post, description) => ({
  userId: u._id, postId: post._id, firstName: u.firstName, lastName: u.lastName, userPicturePath: u.picturePath, description,
});
await Comment.create([
  comentar(bruno, posts[2], "Vi un perrito así en la avenida Ecuador, a eso de las seis."),
  comentar(carla, posts[2], "Voy a preguntar en la tienda de la esquina."),
]);
await PostPet.create({
  petId: toby._id, userId: ana._id, firstName: "Toby", lastName: "Quiroga", location: ana.location,
  description: "Primer paseo del año.", picturePath: ["toby.png"], userPicturePath: "toby.png",
});

const charla = await Conversation.create({ members: [String(ana._id), String(bruno._id)] });
for (const [quien, text] of [[bruno, "Hola, creo que vi a Toby."], [ana, "¿En serio? ¿Dónde?"], [bruno, "En la Ecuador, iba hacia la plaza."]]) {
  await Message.create({ conversationId: charla._id, sender: String(quien._id), text });
}

console.log("Listo. Entra con ana@example.com, bruno@example.com o carla@example.com; la contraseña es husmow.");
await mongoose.disconnect();
