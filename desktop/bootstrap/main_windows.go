// Windows GUI installer bundle. The generated setup.exe is included only when building.
package main
import (
    "crypto/sha256"
    _ "embed"
    "encoding/hex"
    "fmt"
    "os"
    "os/exec"
    "path/filepath"
    "strings"
    "syscall"
    "unsafe"
)

//go:embed setup.exe
var installer []byte
var installerSHA string
var version = "1.0.2"

func showError(err error) {
    mb:=syscall.NewLazyDLL("user32.dll").NewProc("MessageBoxW")
    text,_:=syscall.UTF16PtrFromString("AtlasForge Prism could not start setup.\n"+err.Error())
    title,_:=syscall.UTF16PtrFromString("AtlasForge Prism")
    mb.Call(0,uintptr(unsafe.Pointer(text)),uintptr(unsafe.Pointer(title)),0x10)
}

func launchInstalled() bool {
    base:=os.Getenv("LOCALAPPDATA")
    if base=="" {return false}
    // Default per-user installation path. Custom locations are supported by NSIS;
    // rerunning the download there simply opens its normal setup/repair screen.
    for _,name:=range []string{"AtlasForge Prism","atlasforge-prism-desktop"} {
        dir:=filepath.Join(base,"Programs",name)
        marker,err:=os.ReadFile(filepath.Join(dir,"resources","desktop-version.txt"))
        if err!=nil || strings.TrimSpace(string(marker))!=version {continue}
        exe:=filepath.Join(dir,"AtlasForge Prism.exe")
        if stat,err:=os.Stat(exe);err!=nil||!stat.Mode().IsRegular(){continue}
        cmd:=exec.Command(exe)
        if cmd.Start()==nil {_=cmd.Process.Release();return true}
    }
    return false
}

func run() error {
    if launchInstalled(){return nil}
    digest:=sha256.Sum256(installer)
    if len(installerSHA)!=64||!strings.EqualFold(hex.EncodeToString(digest[:]),installerSHA) {
        return fmt.Errorf("embedded setup SHA-256 verification failed")
    }
    dir,err:=os.MkdirTemp("","AtlasForge-Prism-setup-");if err!=nil{return err}
    defer os.RemoveAll(dir)
    target:=filepath.Join(dir,"AtlasForge-Prism-Setup.exe")
    if err=os.WriteFile(target,installer,0600);err!=nil{return err}
    // Direct launch: the user sees the normal per-user installer. No elevation,
    // shell command, unattended install, or downloaded code beyond the embedded
    // and verified artifact is involved.
    cmd:=exec.Command(target)
    if err=cmd.Run();err!=nil{
        if exit,ok:=err.(*exec.ExitError);ok && (exit.ExitCode()==1||exit.ExitCode()==2) {return nil}
        return err
    }
    return nil
}
func main(){if err:=run();err!=nil{showError(err)}}
