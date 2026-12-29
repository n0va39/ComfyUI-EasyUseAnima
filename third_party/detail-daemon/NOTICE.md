# Detail Daemon

[muerrilla](https://github.com/muerrilla/sd-webui-detail-daemon) introduced the approach.
We used the [ComfyUI implementation by Jonseed](https://github.com/Jonseed/ComfyUI-Detail-Daemon/blob/main/detail_daemon_node.py)
as the behavior reference for the smooth envelope and CFG scaling. The reviewed
Git blob is `2e1ae49df417ec37f31cd56b56fb3586f3f5bba7`. See the included [MIT license](LICENSE).

EasyUse Anima computes its own curve for each sampler run. It interpolates on the
guider's device, limits large offsets and uses ComfyUI model wrappers. It leaves
the solver and inpaint mask schedule in place. No external node installation or
additional model weights are needed.
