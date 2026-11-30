<template>
  <div class="gi_table_page">
    <GiTable
      title="代理商管理"
      row-key="id"
      :data="dataList"
      :columns="columns"
      :loading="loading"
      :scroll="{ x: '100%', y: '100%', minWidth: 1000 }"
      :pagination="pagination"
      :disabled-tools="['size']"
      :disabled-column-keys="['name']"
      @refresh="search"
    >
      <template #toolbar-left>
        <a-input-search
          v-model="queryForm.name"
          placeholder="请输入机构名称"
          allow-clear
          @search="search"
          @press-enter="search"
        />
        <a-input-search
          v-model="queryForm.code"
          placeholder="请输入机构编码"
          allow-clear
          @search="search"
          @press-enter="search"
        />
        <a-select
          v-model="queryForm.status"
          placeholder="状态"
          allow-clear
          style="width: 120px"
          @change="search"
        >
          <a-option :value="1">启用</a-option>
          <a-option :value="2">禁用</a-option>
        </a-select>
        <a-button @click="reset">
          <template #icon><icon-refresh /></template>
          <template #default>重置</template>
        </a-button>
      </template>
      <template #toolbar-right>
        <a-button v-permission="['education:agent:create']" type="primary" @click="onAdd">
          <template #icon><icon-plus /></template>
          <template #default>新增</template>
        </a-button>
        <a-button v-permission="['education:agent:export']" @click="onExport">
          <template #icon><icon-download /></template>
          <template #default>导出</template>
        </a-button>
      </template>
      <template #action="{ record }">
        <a-space>
          <a-link v-permission="['education:agent:recharge']" title="充值" @click="onRecharge(record)">
            <icon-wallet style="margin-right: 4px" />
            充值
          </a-link>
          <a-link v-permission="['education:agent:update']" title="修改" @click="onUpdate(record)">修改</a-link>
          <a-link
            v-permission="['education:agent:delete']"
            status="danger"
            title="删除"
            @click="onDelete(record)"
          >
            删除
          </a-link>
        </a-space>
      </template>
    </GiTable>

    <AgentAddModal ref="AgentAddModalRef" @save-success="search" />
    <AgentRechargeModal ref="AgentRechargeModalRef" @save-success="search" />
  </div>
</template>

<script setup lang="ts">
import type { TableInstance } from '@arco-design/web-vue'
import AgentAddModal from './AgentAddModal.vue'
import AgentRechargeModal from './AgentRechargeModal.vue'
import { type AgentResp, type AgentQuery, deleteAgent, exportAgent, listAgent } from '@/apis/agent/manager'
import { useDownload, useTable } from '@/hooks'
import { isMobile } from '@/utils'
import has from '@/utils/has'

defineOptions({ name: 'AgentManager' })

onMounted(() => {
  search()
})

const queryForm = reactive<AgentQuery>({
  name: undefined,
  code: undefined,
  status: undefined,
  sort: ['updateTime,desc']
})

const {
  tableData: dataList,
  loading,
  pagination,
  search,
  handleDelete
} = useTable((page) => listAgent({ ...queryForm, ...page }), {
  immediate: false,
  paginationOption: {
    defaultPageSize: 20,
    defaultSizeOptions: [10, 20, 30, 40, 50]
  }
})

const columns: TableInstance['columns'] = [
  { title: '机构编码', dataIndex: 'code', slotName: 'code', width: 150 },
  { title: '机构名称', dataIndex: 'name', slotName: 'name', width: 200 },
  { title: '别名', dataIndex: 'alias', slotName: 'alias', width: 150 },
  // { title: '邀请码', dataIndex: 'inviteCode', slotName: 'inviteCode', width: 120 },
  {
    title: '余额',
    dataIndex: 'balance',
    width: 120,
    align: 'right',
    render: ({ record }) => {
      const balance = record.balance || 0
      return `¥${Number(balance).toFixed(2)}`
    }
  },
  { title: '备注', dataIndex: 'remark', slotName: 'remark', width: 120, ellipsis: true, tooltip: true },
  // { title: '更新时间', dataIndex: 'updateTime', slotName: 'updateTime', width: 180 },
  {
    title: '操作',
    dataIndex: 'action',
    slotName: 'action',
    width: 200,
    align: 'center',
    fixed: !isMobile() ? 'right' : undefined,
    show: has.hasPermOr(['education:agent:recharge', 'education:agent:update', 'education:agent:delete'])
  }
]

const reset = () => {
  queryForm.name = undefined
  queryForm.code = undefined
  queryForm.status = undefined
  search()
}

const onDelete = (record: AgentResp) => {
  return handleDelete(() => deleteAgent(record.id), {
    content: `是否确定删除代理商「${record.name}」？`,
    showModal: true
  })
}

const onExport = () => {
  useDownload(() => exportAgent(queryForm))
}

const AgentAddModalRef = ref<InstanceType<typeof AgentAddModal>>()

const onAdd = () => {
  AgentAddModalRef.value?.onAdd()
}

const onUpdate = (record: AgentResp) => {
  AgentAddModalRef.value?.onUpdate(record.id)
}

const AgentRechargeModalRef = ref<InstanceType<typeof AgentRechargeModal>>()

const onRecharge = (record: AgentResp) => {
  AgentRechargeModalRef.value?.onRecharge(record)
}
</script>

<style scoped lang="scss">
</style>
