import { resolve, basename, dirname, format, parse } from 'path';
import { mkdir, writeFile } from 'fs/promises';
import { getAllFiles } from '../../utils.js';
import type { Config } from '../../config.js';
import type { JsonReport } from '../types.js';

const INDEX_PLACEHOLDER = '[index]';

export abstract class Formatter {
	protected config: Config;

	protected abstract extension: string;

	protected abstract parse(data: JsonReport): Promise<string> | string;

	public constructor(config: Config) {
		this.config = config;
	}

	/**
	 * Writes the report to the file system and returns the path to the report.
	 */
	public async write(data: JsonReport): Promise<string> {
		const path = this.getOutputPath();
		const content = await this.parse(data);

		if (!path.includes(INDEX_PLACEHOLDER)) {
			await mkdir(dirname(path), { recursive: true });
			await writeFile(path, content);

			return path;
		}

		// Other builds can write reports at the same time, so skip the indexes taken in the meantime.
		for (let index = await this.getNextIndex(path); ; index++) {
			const indexedPath = path.replace(INDEX_PLACEHOLDER, String(index));

			await mkdir(dirname(indexedPath), { recursive: true });

			try {
				await writeFile(indexedPath, content, { flag: 'wx' });

				return indexedPath;
			} catch (error) {
				if ((error as NodeJS.ErrnoException).code !== 'EEXIST') {
					throw error;
				}
			}
		}
	}

	/**
	 * Returns the output path for the report based on the configuration. It ensures
	 * that the path is absolute and has proper extension.
	 */
	private getOutputPath(): string {
		const configPath = resolve(process.cwd(), this.config.outputDir, this.config.filename);

		// This ensure that the path, filename, and extension are correctly formatted.
		return format({
			...parse(configPath),
			base: '',
			ext: this.extension
		});
	}

	/**
	 * Returns the next available index based on existing files in the output directory.
	 */
	private async getNextIndex(path: string): Promise<number> {
		const { dir, base } = parse(path);
		const regex = new RegExp('^' + base.replace(INDEX_PLACEHOLDER, '(\\d+)') + '$');

		const versions = (await getAllFiles(dir))
			.map(path => basename(path).match(regex))
			.filter(match => match !== null)
			.map(match => parseInt(match[1], 10));

		return Math.max(...versions, -1) + 1;
	}
}
