@echo off
rem Build MorseTrinhDien.exe with the C# compiler built into Windows (.NET Framework 4) - nothing to install.
cd /d "%~dp0"
"%WINDIR%\Microsoft.NET\Framework64\v4.0.30319\csc.exe" /nologo /target:winexe /optimize+ /codepage:65001 /win32icon:morse.ico /out:MorseTrinhDien.exe /r:System.Windows.Forms.dll /r:System.Drawing.dll /r:System.Management.dll /r:System.Web.Extensions.dll MorseTrinhDien.cs
