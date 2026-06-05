Set shell = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")
projectDir = fso.GetParentFolderName(WScript.ScriptFullName)
shell.CurrentDirectory = projectDir
logPath = projectDir & "\desktop-start.log"
env = "set WHITEBOARD_FLOATING_DEV_URL=http://127.0.0.1:5174/?view=C02&demo=latest&clean=1 && "
shell.Run "cmd /c " & env & "npm run desktop >> """ & logPath & """ 2>>&1", 0, False
