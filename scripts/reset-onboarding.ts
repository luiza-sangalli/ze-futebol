import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function resetOnboarding(phoneNumber: string) {
  // Remove o flag de onboarding
  await prisma.userPreference.deleteMany({
    where: { phoneNumber }
  })
  
  // Limpa sessão também
  await prisma.session.deleteMany({
    where: { phoneNumber }
  })
  
  console.log(`✅ Onboarding resetado para ${phoneNumber}`)
}

resetOnboarding('5511959915559')
  .then(() => prisma.$disconnect())
  .catch(console.error)
