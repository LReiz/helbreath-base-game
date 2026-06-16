<script setup lang="ts">
import ServerStatus from '@/components/dashboard/ServerStatus.vue'
import PlayerList from '@/components/dashboard/PlayerList.vue'
import CommandConsole from '@/components/dashboard/CommandConsole.vue'
</script>

<template>
    <div class="flex h-full flex-col gap-3 p-3 overflow-hidden">
        <ServerStatus />
        <div class="grid flex-1 grid-cols-1 gap-3 overflow-hidden lg:grid-cols-3">
            <div class="col-span-1 overflow-hidden lg:col-span-2">
                <PlayerList />
            </div>
            <div class="col-span-1 overflow-hidden">
                <CommandConsole />
            </div>
        </div>
    </div>
</template>
