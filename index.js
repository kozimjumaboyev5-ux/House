
require('dotenv').config();

const fs = require('fs');
const path = require('path');
const { Telegraf, Markup } = require('telegraf');

const BOT_TOKEN = process.env.BOT_TOKEN;
const USERS_FILE = path.join(__dirname, 'users.json');

if (!BOT_TOKEN) {
  console.error("❌ .env faylida BOT_TOKEN topilmadi!");
  process.exit(1);
}

const bot = new Telegraf(BOT_TOKEN);
const pendingUsers = new Map();

// FOYDALANUVCHILAR FAYLI
function getUsers() {
  try {
    if (!fs.existsSync(USERS_FILE)) {
      fs.writeFileSync(USERS_FILE, '[]', 'utf8');
    }

    return JSON.parse(fs.readFileSync(USERS_FILE, 'utf8'));
  } catch (error) {
    console.error(error);
    return [];
  }
}

// FOYDALANUVCHINI SAQLASH
function saveUser(user) {
  const users = getUsers();

  const index = users.findIndex(
    item => item.telegramId === user.telegramId
  );

  if (index !== -1) {
    users[index] = user;
  } else {
    users.push(user);
  }

  fs.writeFileSync(
    USERS_FILE,
    JSON.stringify(users, null, 2),
    'utf8'
  );
}

// ASOSIY MENYU
const mainMenu = Markup.keyboard([
  ["🏠 Xonadon tanlash", "📅 Ko'rik belgilash"],
  ["📞 Menejer bilan aloqa", "ℹ️ Xonadon haqida"]
]).resize();

// XONADONLAR MENYUSI
const apartmentsMenu = Markup.keyboard([
  ["1 xonali (39,4 m²)", "1 xonali (44,2 m²)"],
  ["2 xonali (62,4 m²)", "2 xonali (62,8 m²)"],
  ["3 xonali (85,7 m²)"],
  ["⬅️ Ortga"]
]).resize();

// XONADONLAR MA'LUMOTLARI
const apartmentDetails = {
  "1 xonali (39,4 m²)":
    "🏢 1 xonali xonadon — 39,4 m²\n\n" +
    "• Xoll: 8,56 m²\n" +
    "• Mehmonxona: 14,72 m²\n" +
    "• Oshxona: 8,53 m²\n" +
    "• Sanuzel: 2,72 m²",

  "1 xonali (44,2 m²)":
    "🏢 1 xonali xonadon — 44,2 m²\n\n" +
    "• Xoll: 12,96 m²\n" +
    "• Mehmonxona: 14,72 m²\n" +
    "• Oshxona: 8,53 m²\n" +
    "• Sanuzel: 2,9 m²",

  "2 xonali (62,4 m²)":
    "🏢 2 xonali xonadon — 62,4 m²\n\n" +
    "• Xoll: 12,2 m²\n" +
    "• Mehmonxona: 14,72 m²\n" +
    "• Yotoqxona: 12,81 m²\n" +
    "• Garderob: 4,82 m²\n" +
    "• Oshxona: 8,53 m²\n" +
    "• Sanuzel: 2,9 m²",

  "2 xonali (62,8 m²)":
    "🏢 2 xonali xonadon — 62,8 m²\n\n" +
    "• Xoll: 12,96 m²\n" +
    "• Mehmonxona: 14,72 m²\n" +
    "• Yotoqxona: 18,2 m²\n" +
    "• Oshxona: 8,53 m²\n" +
    "• Sanuzel: 2,9 m²",

  "3 xonali (85,7 m²)":
    "🏢 3 xonali xonadon — 85,7 m²\n\n" +
    "• Xoll: 16,6 m²\n" +
    "• Mehmonxona: 14,72 m²\n" +
    "• Yotoqxona 1: 12,81 m²\n" +
    "• Yotoqxona 2: 18,2 m²\n" +
    "• Garderob: 4,82 m²\n" +
    "• Oshxona: 8,53 m²\n" +
    "• Sanuzel: 2,9 m²"
};

// TELEFONNI SAQLASH
async function savePhone(ctx, phone) {
  const pending = pendingUsers.get(ctx.from.id);

  if (!pending || !pending.name) {
    return ctx.reply("Iltimos, /start buyrug'ini bosing.");
  }

  const user = {
    telegramId: ctx.from.id,
    username: ctx.from.username || '',
    name: pending.name,
    phone: phone,
    registeredAt: new Date().toISOString()
  };

  try {
    saveUser(user);
    pendingUsers.delete(ctx.from.id);

    await ctx.reply(
      "✅ Ko'rik uchun muvaffaqiyatli ro'yxatdan o'tdingiz!\n\n" +
      "👤 Ism: " + user.name + "\n" +
      "📞 Telefon: " + user.phone + "\n\n" +
      "📞 Menejerlarimiz tez orada siz bilan bog'lanishadi.",
      mainMenu
    );
  } catch (error) {
    console.error("Saqlash xatosi:", error);
    await ctx.reply("❌ Ma'lumotni saqlashda xatolik yuz berdi.");
  }
}

// START — FAQAT SALOMLASHISH
bot.start(async (ctx) => {
  pendingUsers.delete(ctx.from.id);

  return ctx.reply(
    "🏠 Assalomu alaykum!\n\n" +
    "Star House Residence botiga xush kelibsiz!\n\n" +
    "Bizning xonadonlarimiz bilan tanishing va o'zingizga mos xonadonni tanlang.\n\n" +
    "👇 Kerakli bo'limni tanlang:",
    mainMenu
  );
});

// TELEFON KONTAKTINI QABUL QILISH
bot.on('contact', async (ctx) => {
  const pending = pendingUsers.get(ctx.from.id);

  if (!pending || pending.step !== 'phone') {
    return;
  }

  const contact = ctx.message.contact;

  if (contact.user_id && contact.user_id !== ctx.from.id) {
    return ctx.reply(
      "❌ Iltimos, o'zingizning telefon raqamingizni yuboring."
    );
  }

  await savePhone(ctx, contact.phone_number);
});

// BARCHA MATN XABARLARI
bot.on('text', async (ctx) => {
  const message = ctx.message.text.trim();
  const userId = ctx.from.id;
  const pending = pendingUsers.get(userId);

  // ISMNI QABUL QILISH
  if (pending && pending.step === 'name') {
    if (message.length < 2 || message.length > 100) {
      return ctx.reply("❌ Ism va familiyangizni to'g'ri kiriting.");
    }

    pending.name = message;
    pending.step = 'phone';

    return ctx.reply(
      "📞 Endi telefon raqamingizni yuboring.\n\n" +
      "Pastdagi tugmani bosib raqamingizni jo'nating yoki +998901234567 ko'rinishida yozing.",
      Markup.keyboard([
        [Markup.button.contactRequest("📱 Telefon raqamni yuborish")]
      ]).resize().oneTime()
    );
  }

  // TELEFON RAQAMINI QABUL QILISH
  if (pending && pending.step === 'phone') {
    const phone = message.replace(/[\s()-]/g, '');

    if (!/^\+?\d{9,15}$/.test(phone)) {
      return ctx.reply(
        "❌ Telefon raqam noto'g'ri.\n" +
        "Masalan: +998901234567"
      );
    }

    return savePhone(ctx, phone);
  }

  // XONADON TANLASH
  if (message === "🏠 Xonadon tanlash") {
    return ctx.reply(
      "🏢 Qiziqtirgan xonadon turini tanlang:",
      apartmentsMenu
    );
  }

  // XONADON HAQIDA
  if (message === "ℹ️ Xonadon haqida") {
    return ctx.reply(
      "🏠 Xonadonlarimiz haqida batafsil ma'lumot:\n\n" +
      "Kerakli xonadon turini tanlang:",
      apartmentsMenu
    );
  }

  // XONADON MA'LUMOTLARI
  if (apartmentDetails[message]) {
    return ctx.reply(
      apartmentDetails[message],
      apartmentsMenu
    );
  }

  // ORQAGA
  if (message === "⬅️ Ortga") {
    return ctx.reply(
      "🏠 Asosiy menyuga qaytdingiz:",
      mainMenu
    );
  }

  // KO'RIK BELGILASH
  if (message === "📅 Ko'rik belgilash") {
    pendingUsers.set(userId, { step: 'name' });

    return ctx.reply(
      "📅 Xonadon ko'rigiga yozilish\n\n" +
      "Iltimos, ism va familiyangizni kiriting:"
    );
  }

  // MENEJER BILAN ALOQA
  if (message === "📞 Menejer bilan aloqa") {
    return ctx.reply(
      "📞 Menejer bilan bog'lanish:\n\n" +
      "+998 88 459 77 77\n" +
      "+998 97 956 00 00",
      mainMenu
    );
  }
});

// XATOLIKLARNI USHLASH
bot.catch((error, ctx) => {
  console.error("❌ Bot xatosi:", error);
});

// BOTNI ISHGA TUSHIRISH
bot.launch()
  .then(() => {
    console.log("✅ Star House Residence bot ishga tushdi!");
  })
  .catch((error) => {
    console.error("❌ Botni ishga tushirishda xatolik:", error);
  });

process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));
