Option Explicit
' Movi Transfer — crea un acceso directo en la carpeta Inicio para arrancar con Windows.
Dim fso, sh, base, inicio, lnk
Set fso = CreateObject("Scripting.FileSystemObject")
Set sh = CreateObject("WScript.Shell")
base = fso.GetParentFolderName(WScript.ScriptFullName)
inicio = sh.SpecialFolders("Startup")

Set lnk = sh.CreateShortcut(inicio & "\Movi Transfer.lnk")
lnk.TargetPath = "wscript.exe"
lnk.Arguments = """" & base & "\asegurar-servidor.vbs"""
lnk.WorkingDirectory = base
lnk.Description = "Movi Transfer - asegura el servidor de archivos"
lnk.WindowStyle = 7
lnk.Save

MsgBox "Movi Transfer arrancara al iniciar sesion." & vbCrLf & _
       "Acceso creado en:" & vbCrLf & inicio & vbCrLf & vbCrLf & _
       "Para que ademas se compruebe solo cada 5 minutos, ejecuta una vez:" & vbCrLf & _
       "INSTALAR-VIGILANTE.cmd", 64, "Movi Transfer"
