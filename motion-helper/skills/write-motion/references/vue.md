# Motion for Vue

Install `motion-v` (a separate package from `motion`). Nuxt: add `motion-v/nuxt` to `modules`.

Exit needs `AnimatePresence` and a stable `:key` on the child that is removed.

```vue
<script setup lang="ts">
import { AnimatePresence, MotionConfig, motion, useScroll } from "motion-v"
import { ref } from "vue"

const open = ref(true)
const { scrollYProgress } = useScroll()
</script>

<template>
    <MotionConfig reduced-motion="user">
        <motion.div :style="{ scaleX: scrollYProgress, originX: 0, height: '4px' }" />
        <button @click="open = !open">Toggle</button>
        <AnimatePresence>
            <motion.div
                v-if="open"
                key="panel"
                :initial="{ opacity: 0, y: 12 }"
                :animate="{ opacity: 1, y: 0 }"
                :exit="{ opacity: 0 }"
                :while-hover="{ scale: 1.02 }"
            />
        </AnimatePresence>
    </MotionConfig>
</template>
```
