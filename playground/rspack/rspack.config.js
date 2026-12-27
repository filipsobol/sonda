import { defineConfig } from '@rspack/cli';
import Sonda from 'sonda/rspack';

export default defineConfig({
	entry: './src/index.js',
	devtool: 'source-map',
	output: {
		filename: 'index.js',
		clean: true
	},
	plugins: [
		new Sonda({
			format: 'html',
			open: false
		})
		// new RsdoctorRspackPlugin( {
		// 	disableClientServer: true,
		// 	mode: 'brief',
		// 	brief: {
		// 		reportHtmlName: 'rsdoctor-report.html',
		// 		writeDataJson: true
		// 	},
		// 	supports: {
		// 		generateTileGraph: true
		// 	}
		// } )
	],
	module: {
		rules: [
			{
				test: /\.css$/,
				type: 'css/auto'
			}
		]
	}
});
