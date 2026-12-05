Option Explicit
' Movi Transfer — quita el arranque automático con Windows y el vigilante.
Dim sh, inicio, lnk, fso
Set sh = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")
inicio = sh.SpecialFolders("Startup")
lnk = inicio & "\Movi Transfer.lnk"

If fso.FileExists(lnk) Then
  fso.DeleteFile lnk, True
  MsgBox "Arranque automatico desactivado.", 64, "Movi Transfer"
Else
  MsgBox "No habia ningun arranque automatico instalado.", 64, "Movi Transfer"
End If

' Quita tambien la comprobacion periodica si existe.
sh.Run "schtasks.exe /delete /tn ""Movi Transfer vigilante"" /f", 0, True
