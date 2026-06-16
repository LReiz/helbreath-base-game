import type {
    BaseMessage,
    AdminChatLogData,
    AdminPlayerConnectedData,
    AdminPlayerDisconnectedData,
    PongData,
    ErrorData,
} from '@/types/protocol'
import type {
    SpectatorInitData,
    PositionUpdateData,
    NpcSpawnData,
    NpcMoveData,
    EntityDeathData,
    EntityHpUpdateData,
} from '@/types/spectator'

export interface StoreHandlers {
    chatAddMessage: (data: AdminChatLogData) => void
    playersHandleConnected: (data: AdminPlayerConnectedData) => void
    playersHandleDisconnected: (data: AdminPlayerDisconnectedData) => void
    connectionHandlePong: (data: PongData) => void
    connectionHandleError: (data: ErrorData) => void
    eventsLogPlayerConnect: (data: AdminPlayerConnectedData) => void
    eventsLogPlayerDisconnect: (data: AdminPlayerDisconnectedData) => void
    eventsLogChat: (data: AdminChatLogData) => void
    eventsLogError: (data: ErrorData) => void
    spectatorHandleInit: (data: SpectatorInitData) => void
    spectatorHandlePositionUpdate: (data: PositionUpdateData) => void
    spectatorHandleNpcSpawn: (data: NpcSpawnData) => void
    spectatorHandleNpcMove: (data: NpcMoveData) => void
    spectatorHandleEntityDeath: (data: EntityDeathData) => void
    spectatorHandleEntityHpUpdate: (data: EntityHpUpdateData) => void
    spectatorHandleNpcDespawn: (entityId: number) => void
}

export function createMessageHandler(stores: StoreHandlers): (msg: BaseMessage) => void {
    return (msg: BaseMessage) => {
        switch (msg.type) {
            case 'admin_chat_log': {
                const data = msg.data as unknown as AdminChatLogData
                stores.chatAddMessage(data)
                stores.eventsLogChat(data)
                break
            }
            case 'admin_player_connected': {
                const data = msg.data as unknown as AdminPlayerConnectedData
                stores.playersHandleConnected(data)
                stores.eventsLogPlayerConnect(data)
                break
            }
            case 'admin_player_disconnected': {
                const data = msg.data as unknown as AdminPlayerDisconnectedData
                stores.playersHandleDisconnected(data)
                stores.eventsLogPlayerDisconnect(data)
                break
            }
            case 'pong':
                stores.connectionHandlePong(msg.data as unknown as PongData)
                break
            case 'error': {
                const data = msg.data as unknown as ErrorData
                stores.connectionHandleError(data)
                stores.eventsLogError(data)
                break
            }
            case 'admin_spectator_init': {
                stores.spectatorHandleInit(msg.data as unknown as SpectatorInitData)
                break
            }
            case 'player_position_update': {
                stores.spectatorHandlePositionUpdate(msg.data as unknown as PositionUpdateData)
                break
            }
            case 'npc_spawn': {
                stores.spectatorHandleNpcSpawn(msg.data as unknown as NpcSpawnData)
                break
            }
            case 'npc_move': {
                stores.spectatorHandleNpcMove(msg.data as unknown as NpcMoveData)
                break
            }
            case 'entity_death': {
                stores.spectatorHandleEntityDeath(msg.data as unknown as EntityDeathData)
                break
            }
            case 'entity_hp_update': {
                stores.spectatorHandleEntityHpUpdate(msg.data as unknown as EntityHpUpdateData)
                break
            }
            case 'npc_despawn': {
                stores.spectatorHandleNpcDespawn(msg.data.entity_id as number)
                break
            }
        }
    }
}
