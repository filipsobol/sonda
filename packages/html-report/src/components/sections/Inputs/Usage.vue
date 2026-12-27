<template>
	<Collapsible
		v-if="parentAssets.length"
		v-model="show"
	>
		<template #title>Usage</template>
		<template #description>Usage details in the selected asset</template>

		<div class="mt-4 mb-2 flex gap-3">
			<span class="text-xl font-bold">Usage in</span>

			<BaseSelect
				v-model="usedIn"
				:options="parentAssets"
			/>

			<BaseButton
				:link="true"
				:href="router.getUrl('assets/details', { item: usedIn })"
			>
				Asset details
			</BaseButton>
		</div>

		<h4 class="mt-4 mb-4 text-lg font-bold text-gray-700">Size</h4>

		<div class="overflow-hidden rounded-lg border border-gray-200 shadow-xs">
			<table class="w-full table-fixed text-left text-sm">
				<colgroup>
					<col style="width: 210px" />
					<col style="width: 100%" />
				</colgroup>

				<tbody class="text-gray-500">
					<tr>
						<td class="border-r border-r-gray-100 bg-gray-50 p-3 font-bold whitespace-nowrap">Bundled size</td>
						<td class="p-3 font-normal">{{ formatSize(chunk!.uncompressed) }}</td>
					</tr>
					<tr class="border-t border-gray-100">
						<td class="border-r border-r-gray-100 bg-gray-50 p-3 font-bold whitespace-nowrap">Approx. GZIP size</td>
						<td class="p-3 font-normal">
							{{ report!.metadata.gzip ? formatSize(chunk!.gzip!) : '-' }}
						</td>
					</tr>
					<tr class="border-t border-gray-100">
						<td class="border-r border-r-gray-100 bg-gray-50 p-3 font-bold whitespace-nowrap">Approx. Brotli size</td>
						<td class="p-3 font-normal">
							{{ report!.metadata.brotli ? formatSize(chunk!.brotli!) : '-' }}
						</td>
					</tr>
				</tbody>
			</table>
		</div>

		<DependencyTree
			:name
			:asset="usedIn"
		/>
		<SourceCode :name />
	</Collapsible>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { router } from '@/router.js';
import { getChunkResource, report } from '@/report.js';
import { formatSize } from '@/format.js';
import BaseButton from '@components/common/Button.vue';
import BaseSelect from '@components/common/Select.vue';
import Collapsible from '@/components/common/Collapsible.vue';
import DependencyTree from './DependencyTree.vue';
import SourceCode from './SourceCode.vue';
import type { ChunkResource } from 'sonda';

interface Props {
	name: string;
}

const props = defineProps<Props>();

const show = computed(router.computedQuery('usage', false));

const parentAssets = computed(() => {
	return report
		.value!.resources.filter(
			(resource): resource is ChunkResource => resource.kind === 'chunk' && resource.name === props.name
		)
		.map(resource => ({
			label: resource.parent!,
			value: resource.parent!
		}));
});

const usedIn = computed(router.computedQuery('usedIn', parentAssets.value[0]?.value || ''));

const chunk = computed(() => (usedIn.value && getChunkResource(props.name, usedIn.value)) || null);
</script>
