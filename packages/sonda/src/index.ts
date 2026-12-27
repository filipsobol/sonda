// Integrations
export { SondaEsbuildPlugin, processEsbuildMetafile } from './integrations/esbuild.js';
export { SondaRollupPlugin } from './integrations/rollup.js';
export { SondaVitePlugin } from './integrations/vite.js';
export { SondaWebpackPlugin } from './integrations/webpack.js';

// Report
export { Report, writeMergedReport } from './report/report.js';
export type {
	JsonReport,
	Metadata,
	ResourceBase,
	FilesystemResource,
	SourcemapResource,
	AssetResource,
	ChunkResource,
	Connection,
	Dependency,
	Issue,
	IssueSeverity,
	Resource,
	Sizes,
	ResourceKind,
	ConnectionKind,
	FileType,
	ModuleFormat,
	SourceMap,
	DecodedReportSourceMap
} from './report/types.js';

// Config
export { Config, type UserOptions, type IntegrationOptions, type Integration } from './config.js';

// Utils
export { normalizePath, getTypeByName } from './utils.js';
