(function($){
    var l10n = Upfront.Settings && Upfront.Settings.l10n
            ? Upfront.Settings.l10n.global.views
            : Upfront.mainData.l10n.global.views
        ;
    define([
        'scripts/upfront/upfront-views-editor/commands/command',
        "text!upfront/templates/overlay_grid.html"
    ], function ( Command, overlay_grid_tpl ) {
        var active_command;

        return Command.extend({
            className: "command-grid sidebar-commands-small-button icon-button",

            render: function () {
                if (active_command && active_command !== this) active_command.stopListening(Upfront.Events);
                active_command = this;
                this.stopListening(Upfront.Events);
                this.listenTo(Upfront.Events, "entity:region:added", this.update_grid);
                this.listenTo(Upfront.Events, "upfront:layout_size:change_breakpoint", this.update_grid);
                this.listenTo(Upfront.Events, "upfront:grid:updated", this.update_grid);
                this.listenTo(Upfront.Events, "grid:refresh", this.update_grid);
                this.listenTo(Upfront.Events, "grid:toggle", this.on_click);
                this.$el.addClass('upfront-icon upfront-icon-grid');
                this.update_button();
            },
            on_click: function () {
                if (!$('.upfront-overlay-grid').length) this.create_grid();
                this.toggle_grid();
            },
            create_grid: function () {
                this.update_grid();
                //this.attach_event();
            },
            toggle_grid: function () {
                var mode = Upfront.Application.get_gridmode();
                if (mode === 'off') this.show_grid('simple');
                else if (mode === 'simple') this.show_grid('technical');
                else this.hide_grid();
            },
            show_grid: function (mode) {
                mode = mode === 'technical' ? 'technical' : 'simple';
                $('.upfront-overlay-grid')
                    .toggleClass('upfront-overlay-grid-simple', mode === 'simple')
                    .toggleClass('upfront-overlay-grid-technical', mode === 'technical')
                    .addClass('upfront-overlay-grid-show');
                Upfront.Application.set_gridstate(true, mode);
                $('#page').addClass('upfront-grid-visible')
                    .toggleClass('upfront-grid-technical', mode === 'technical');
                this.update_button();
            },
            hide_grid: function () {
                $('.upfront-overlay-grid')
                    .removeClass('upfront-overlay-grid-show upfront-overlay-grid-technical')
                    .addClass('upfront-overlay-grid-simple');
                Upfront.Application.set_gridstate(false);
                $('#page').removeClass('upfront-grid-visible upfront-grid-technical');
                this.update_button();
            },
            update_button: function () {
                var mode = Upfront.Application.get_gridmode(),
                    next_label = mode === 'simple' ? l10n.show_technical_grid
                        : (mode === 'technical' ? l10n.hide_grid : l10n.show_grid),
                    title = l10n.toggle_grid + ': ' + next_label;
                $('.command-grid').add(this.$el)
                    .toggleClass('upfront-icon-grid-active', mode !== 'off')
                    .toggleClass('upfront-icon-grid-technical', mode === 'technical')
                    .attr({'data-grid-mode': mode, 'aria-pressed': mode !== 'off', 'aria-label': title})
                    .prop('title', title);
            },
            update_grid: function (size) {
                var grid = Upfront.Settings.LayoutEditor.Grid,
                    mode = Upfront.Application.get_gridmode();
                $('.upfront-overlay-grid').remove();
                $('.upfront-grid-layout, .upfront-region-side-fixed .upfront-modules_container, .upfront-region-side-lightbox .upfront-modules_container').each(function(){
                    var columns = grid.size,
                        template = _.template(overlay_grid_tpl, {columns: columns, size_class: grid['class'], style: 'simple'});
                    $(this).prepend(template).children('.upfront-overlay-grid').css({
                        '--upfront-grid-baseline': grid.baseline + 'px',
                        '--upfront-grid-major-line': grid.baseline * 5 + 'px',
                        '--upfront-grid-column-padding': grid.column_padding + 'px'
                    });

                    //Adjust grid rulers position
                    Upfront.Application.adjust_grid_padding_settings(this);
                });

                if (mode !== 'off') this.show_grid(mode);
                else this.update_button();
            }
        });

    });
}(jQuery));
