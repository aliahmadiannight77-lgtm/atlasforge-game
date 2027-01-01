//go:build windows

package main

import (
	"errors"
	"fmt"
	"os/exec"
	"syscall"
)

func configureHelper(cmd *exec.Cmd) {
	// A detached helper survives the console host's normal exit, and uses
	// arguments rather than a shell or generated command script.
	cmd.SysProcAttr = &syscall.SysProcAttr{HideWindow: true, CreationFlags: 0x08000000 | 0x00000200}
}
func waitForParent(pid int) error {
	kernel := syscall.NewLazyDLL("kernel32.dll")
	openProcess := kernel.NewProc("OpenProcess")
	closeHandle := kernel.NewProc("CloseHandle")
	wait := kernel.NewProc("WaitForSingleObject")
	// Only SYNCHRONIZE is requested, not process memory or termination access.
	handle, _, openErr := openProcess.Call(uintptr(0x00100000), 0, uintptr(pid))
	if handle == 0 {
		if errno, ok := openErr.(syscall.Errno); ok && errno == 87 {
			return nil
		} // parent already exited
		return fmt.Errorf("could not wait for the original game: %v", openErr)
	}
	defer closeHandle.Call(handle)
	status, _, callErr := wait.Call(handle, uintptr(30000))
	switch status {
	case 0:
		return nil
	case 0x102:
		return errors.New("original game did not exit; update left staged")
	default:
		return fmt.Errorf("waiting for original game failed: %v", callErr)
	}
}
