import { PrismaService } from './prisma.service'

let prismaServiceInstance: PrismaService | null = null

export function prismaServiceFactory(): PrismaService {
  if (!prismaServiceInstance) {
    prismaServiceInstance = new PrismaService()
  }
  return prismaServiceInstance
}
