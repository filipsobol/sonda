<template>
	<div class="flex max-w-7xl flex-col">
		<h2 class="text-2xl font-bold">External dependencies</h2>

		<p class="mt-4 text-gray-500">
			List of external dependencies discovered during the build process, including those that were tree-shaken.
		</p>

		<hr class="mt-4 mb-6 border-gray-100" />

		<div class="mb-4 flex gap-2">
			<SearchInput v-model="search" />

			<Dropdown
				v-model="usedIn"
				:options="availableUsedIn"
				title="Used in"
			>
				<template #icon>
					<IconFunnel :size="16" />
				</template>
			</Dropdown>
		</div>

		<DataTable
			v-model="active"
			v-model:sort="tableSort"
			:columns="COLUMNS"
			:data="paginatedData"
			id="name"
		>
			<template #row="{ item }">
				<td class="p-3 font-normal text-gray-900">{{ item.name }}</td>
			</template>

			<template #collapsible="{ item }">
				<p class="font-bold">Paths</p>

				<ul class="mt-2 list-inside list-disc">
					<li
						v-for="path in item.paths"
						:key="path"
						class="ml-2 text-gray-700"
					>
						{{ path }}
					</li>
				</ul>

				<p class="mt-8 font-bold">Used in</p>

				<ul
					v-if="item.usedIn.length"
					class="mt-2 list-inside list-disc"
				>
					<li
						v-for="path in item.usedIn"
						:key="path"
						class="ml-2 text-gray-700"
					>
						<a
							:href="router.getUrl('assets/details', { item: path })"
							class="rounded-lg px-2 py-1 text-sm font-medium underline-offset-2 outline-hidden hover:underline focus:border-gray-500 focus:ring focus:ring-gray-500"
						>
							{{ path }}
						</a>
					</li>
				</ul>

				<p
					v-else
					class="mt-2 text-gray-400 italic"
				>
					Tree-shaken
				</p>

				<p class="mt-8 font-bold">Imported by</p>

				<ul class="mt-2 list-inside list-disc">
					<li
						v-for="path in item.importedBy"
						:key="path"
						class="ml-2 text-gray-700"
					>
						<a
							:href="router.getUrl('inputs/details', { item: path })"
							class="rounded-lg px-2 py-1 text-sm font-medium underline-offset-2 outline-hidden hover:underline focus:border-gray-500 focus:ring focus:ring-gray-500"
						>
							{{ formatPath(path) }}
						</a>
					</li>
				</ul>
			</template>
		</DataTable>

		<Pagination
			v-model="currentPage"
			:count="filteredData.length"
			:items-per-page="ITEMS_PER_PAGE"
		/>
	</div>
</template>

<script setup lang="ts">
import { ref, computed, watch, type Ref } from 'vue';
import fuzzysort from 'fuzzysort';
import { formatPath } from '@/format';
import { router } from '@/router.js';
import { isPartOfDependency, report } from '@/report.js';
import { parseTableSort, formatTableSortColumn, formatTableSortOrder, sortTableData } from '@/data-table-sort.js';
import SearchInput from '@/components/common/SearchInput.vue';
import DataTable, { type Column, type TableSort } from '@components/common/DataTable.vue';
import Dropdown from '@components/common/Dropdown.vue';
import Pagination from '@components/common/Pagination.vue';
import IconFunnel from '@components/icon/Funnel.vue';
import type { ChunkResource } from 'sonda';

const ITEMS_PER_PAGE = 12;

const USED_IN_OPTIONS = report
	.value!.resources.filter(resource => resource.kind === 'asset')
	.map(output => ({
		label: output.name,
		value: output.name
	}));

const COLUMNS: Array<Column<Item>> = [{ name: 'Name', key: 'name', align: 'left' }];

interface Item {
	name: string;
	paths: Array<string>;
	usedIn: Array<string>;
	importedBy: Array<string>;
}

const data: Ref<Array<Item>> = ref(
	report.value!.dependencies.map(dependency => {
		const importedBy = report
			.value!.connections // Get the edges where the target is the dependency, but the source itself is not.
			// This is to skip sources found in source maps, because in such cases both edges belong to the dependency.
			.filter(({ source, target }) => !isPartOfDependency(source, dependency) && isPartOfDependency(target, dependency))
			.map(({ source }) => source)
			.filter((value, index, self) => self.indexOf(value) === index)
			.toSorted();

		const usedIn = report
			.value!.resources // Get all chunks that belong to the dependency.
			.filter(
				(resource): resource is ChunkResource =>
					resource.kind === 'chunk' && isPartOfDependency(resource.name, dependency)
			)
			.map(resource => resource.parent!)
			.filter((value, index, self) => self.indexOf(value) === index)
			.toSorted();

		return {
			name: dependency.name,
			paths: dependency.paths,
			importedBy,
			usedIn
		};
	})
);

const availableUsedIn = computed(() =>
	USED_IN_OPTIONS.filter(option => data.value.some(dependency => dependency.usedIn.includes(option.value)))
);
const search = computed(router.computedQuery('search', ''));
const usedIn = computed(router.computedQuery('usage', [] as Array<string>));
const sortColumn = computed(router.computedQuery<string>('sortColumn', ''));
const sortOrder = computed(router.computedQuery<string>('sortOrder', ''));
const currentPage = computed(router.computedQuery('page', 1));
const active = computed(router.computedQuery('active', ''));
const tableSort = computed<TableSort | null>({
	get: () => parseTableSort<Item>(sortColumn.value, sortOrder.value, COLUMNS),
	set: value => {
		sortColumn.value = formatTableSortColumn(value);
		sortOrder.value = formatTableSortOrder(value);
	}
});

const filteredData = computed(() => {
	const filtered = data.value.filter(
		item => !usedIn.value.length || item.usedIn.some(path => usedIn.value.includes(path))
	);

	return fuzzysort
		.go(search.value, filtered, {
			key: 'name',
			limit: 0,
			threshold: 0
		})
		.map(dependency => dependency.obj);
});

const sortedData = computed(() => sortTableData(filteredData.value, COLUMNS, tableSort.value));

const paginatedData = computed(() => {
	const start = (currentPage.value - 1) * ITEMS_PER_PAGE;
	const end = start + ITEMS_PER_PAGE;

	return sortedData.value.slice(start, end);
});

watch([search, usedIn, currentPage], () => {
	active.value = '';
});

watch([search, usedIn], () => {
	currentPage.value = 1;
});
</script>
