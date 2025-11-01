const TelegramBot = require("node-telegram-bot-api")
const fs = require("fs")

const token = "8062050939:AAFzQ3OHMIMzzeCB8B-hN1NsNRY2eitegWI"

const bot = new TelegramBot(token, { polling: true })

let waitingUsers = []
let activeChats = {}
let stats = { users: [] }

// Load stats from file if exists
if (fs.existsSync("stats.json")) {
    stats = JSON.parse(fs.readFileSync("stats.json", "utf-8"))
}

function saveStats() {
    fs.writeFileSync("stats.json", JSON.stringify(stats, null, 2))
}

bot.onText(/\/start/, (msg) => {
    const chatId = msg.chat.id

    if (!stats.users.includes(chatId)) {
        stats.users.push(chatId)
        saveStats()
    }

    bot.sendMessage(chatId, "Salom! Anonim chatga xush kelibsiz!", {
        reply_markup: {
            keyboard: [
                [{ text: "Chat izlash" }],
                [{ text: "To'xtatish" }],
                [{ text: "📊 Statistika" }]
            ],
            resize_keyboard: true
        }
    })
})

bot.on("message", (msg) => {
    const chatId = msg.chat.id
    const text = msg.text

    if (text === "Chat izlash") {
        if (activeChats[chatId]) {
            bot.sendMessage(chatId, "❗ Siz allaqachon suhbatdasiz!")
            return
        }

        if (waitingUsers.length > 0) {
            const partnerId = waitingUsers.shift()

            if (partnerId === chatId) return // o‘ziga teng bo‘lsa to‘xtaydi ✅

            activeChats[chatId] = partnerId
            activeChats[partnerId] = chatId

            bot.sendMessage(chatId, "✅ Suhbat topildi! Gaplasha boshlang!")
            bot.sendMessage(partnerId, "✅ Suhbat topildi! Gaplasha boshlang!")
        } else {
            waitingUsers.push(chatId)
            bot.sendMessage(chatId, "⏳ Suhbatdosh izlanmoqda...")
        }

        return
    }

    if (text === "To'xtatish") {
        if (activeChats[chatId]) {
            const partnerId = activeChats[chatId]

            bot.sendMessage(chatId, "❌ Suhbat tugatildi")
            bot.sendMessage(partnerId, "❌ Suhbat tugatildi, qayta /start bosing")

            delete activeChats[partnerId]
            delete activeChats[chatId]
        } else {
            bot.sendMessage(chatId, "Siz hozir hech kim bilan gaplashmayapsiz!")
        }

        const index = waitingUsers.indexOf(chatId)
        if (index !== -1) waitingUsers.splice(index, 1)

        return
    }

    if (text === "📊 Statistika") {
        return bot.sendMessage(chatId, 
`📊 Bot statistikasi:
👤 Jami foydalanuvchilar: ${stats.users.length}
🔍 Kutayotganlar: ${waitingUsers.length}
💬 Suhbatlashayotgan juftliklar: ${Object.keys(activeChats).length / 2}`
        )
    }

    // ✅ Xabarni faqat boshqa userga yuboradi
    if (activeChats[chatId] && activeChats[chatId] !== chatId) {
        bot.sendMessage(activeChats[chatId], text)
    }
})
