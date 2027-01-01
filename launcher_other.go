//go:build !windows

package main

import (
	"errors"
	"os/exec"
)

func configureHelper(cmd *exec.Cmd) {}
func waitForParent(pid int) error   { return errors.New("unsupported update host") }
