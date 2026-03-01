
const cron = require('node-cron');
const Resident = require('../models/Resident');
const RandomCoffeePair = require('../models/RandomCoffeePair');
const crypto = require('crypto'); 


function shuffle(array) {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}


async function matchRandomCoffeeParticipants() {
  try {

    
    const eligibleResidents = await Resident.find({
      status_for_miniapp: 'active',
      role: 'user',
      isSubscribedToRandomCoffee: true
    }).select('_id telegramId');

    ;

    if (eligibleResidents.length < 2) {
      return;
    }

   
    const shuffledResidents = shuffle([...eligibleResidents]);

   
    const pairsToCreate = [];
    const now = new Date();
    const twoWeeksLater = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000); 

    for (let i = 0; i < shuffledResidents.length; i += 2) {
      if (i + 1 < shuffledResidents.length) {
        const user1 = shuffledResidents[i];
        const user2 = shuffledResidents[i + 1];

        
        const pairId = crypto.randomUUID(); 

        pairsToCreate.push({
          pairId,
          user1Id: user1._id,
          user2Id: user2._id,
          matchedAt: now,
          expiresAt: twoWeeksLater
        });

        console.log(` ${user1.telegramId} <-> ${user2.telegramId} (ID: ${pairId})`);
      } else {
        
        console.log(` ${shuffledResidents[i].telegramId} `);
      }
    }

    console.log(` ${pairsToCreate.length}`);

   
    if (pairsToCreate.length > 0) {
      await RandomCoffeePair.insertMany(pairsToCreate);
      console.log(` ${pairsToCreate.length} `);
    }

    
  } catch (err) {
    console.error('', err.message, err.stack);
  }
}

const scheduleExpression = '0 10 1,15 * *';


module.exports = { matchRandomCoffeeParticipants, scheduleExpression };