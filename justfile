# 交互式升级所有包到最新版本
up:
    PNPM_CONFIG_STRICT_DEP_BUILDS=false pnpm up -i --latest

# 安装/升级依赖
i:
    pnpm i

# 开发服务器
dev:
    pnpm dev

# 构建
build:
    pnpm build

# 预览构建产物
preview:
    pnpm preview

# 格式化代码
p:
    pnpm prettier --write .

# 代码检查
lint:
    pnpm lint

# 使用 shadcn/ui 添加组件：just add button / input ... 等价于 npx shadcn@latest add button import { Button } from "@/components/ui/button"
add component:
    npx shadcn@latest add {{ component }}
