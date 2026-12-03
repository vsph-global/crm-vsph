import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read = path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
test('Team layout is route-specific and default view is members',()=>{
 const shell=read('src/components/v2/dashboardLayout.jsx'),team=read('src/pages/Team.jsx');
 assert.match(shell,/flatTeam.*bg-page-bg/s);
 assert.match(team,/useState\('members'\)/);
 assert.doesNotMatch(team,/className="card\b/);
 assert.match(team,/aria-label="Employee directory"/);
 assert.match(team,/scope="row"/);
});
test('preview is dev-only, memory isolated and uses real guarded workspace',()=>{
 assert.match(read('src/main.jsx'),/import\.meta\.env\.DEV && isTeamPreview\(\)/);
 assert.match(read('src/utils/session.js'),/isTeamPreview = \(\) => import\.meta\.env\.DEV/);
 const preview=read('src/dev/TeamWorkspacePreview.jsx');
 assert.match(preview,/configurePreviewApi/);
 assert.match(preview,/<OrgGuard><Team\/><\/OrgGuard>/);
 assert.doesNotMatch(preview,/\bfetch\(|localStorage/);
});
